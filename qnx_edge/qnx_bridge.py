"""
RESQ-RT Host Telemetry Bridge (QNX SDP 8.0 QEMU -> Hugging Face FastAPI Gateway)

Listens on TCP 0.0.0.0:8081 for newline-delimited JSON packets emitted by the
native QNX SDP 8.0 binary (`resq_rt_qnx`) running inside QEMU x86_64 (via
QEMU user-mode host address 10.0.2.2:8081) and relays each priority event over
HTTPS to the live RESQ-RT FastAPI gateway (`/events`), saving verified trace
evidence to `docs/qnx_verification_log.json`.

Usage:
    python qnx_edge/qnx_bridge.py --port 8081
"""

import argparse
import json
import socket
import time
import urllib.request
from pathlib import Path

API_URL = "https://syaefur-resq-rt-api.hf.space/events"
LOG_PATH = Path(__file__).resolve().parents[1] / "docs" / "qnx_verification_log.json"


def relay_event(event: dict, api_url: str) -> dict:
    payload = json.dumps({
        "seq_id": int(event.get("seq_id", 1)),
        "priority": str(event.get("priority", "PRIO_CRITICAL")),
        "confidence": float(event.get("confidence", 0.99)),
    }).encode("utf-8")

    req = urllib.request.Request(
        api_url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    t0 = time.monotonic()
    with urllib.request.urlopen(req, timeout=20) as resp:
        body = json.loads(resp.read().decode("utf-8"))
        rtt_ms = round((time.monotonic() - t0) * 1000.0, 2)
    return {"gateway_rtt_ms": rtt_ms, "gateway_response": body}


def serve(host: str, port: int, api_url: str):
    records = []
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind((host, port))
    srv.listen(16)
    print(f"[RESQ-RT BRIDGE] Listening on {host}:{port}")
    print(f"[RESQ-RT BRIDGE] Forwarding QNX 8.0 events -> {api_url}")
    print("[RESQ-RT BRIDGE] Inside QNX QEMU, run: ./resq_rt_qnx --bridge-host 10.0.2.2 --bridge-port", port)

    try:
        while True:
            conn, addr = srv.accept()
            with conn:
                raw = b""
                while True:
                    chunk = conn.recv(4096)
                    if not chunk:
                        break
                    raw += chunk
                for line in raw.decode("utf-8", errors="replace").splitlines():
                    line = line.strip()
                    if not line:
                        continue
                    try:
                        evt = json.loads(line)
                    except json.JSONDecodeError:
                        continue
                    print(
                        f"  <- QNX ({addr[0]}) seq=#{evt.get('seq_id')} "
                        f"{evt.get('priority')} ipc={evt.get('qnx_ipc_latency_us')} us"
                    )
                    try:
                        relayed = relay_event(evt, api_url)
                        inf = relayed["gateway_response"].get("inference", {})
                        print(
                            f"  -> HF Gateway OK ({relayed['gateway_rtt_ms']} ms) "
                            f"label={inf.get('predicted_label')} conf={inf.get('confidence')}"
                        )
                        records.append({
                            "timestamp_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                            "qnx_event": evt,
                            **relayed,
                        })
                        LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
                        LOG_PATH.write_text(json.dumps(records, indent=2), encoding="utf-8")
                    except Exception as exc:
                        print(f"  !! Gateway relay error: {exc}")
    except KeyboardInterrupt:
        print(f"\n[RESQ-RT BRIDGE] Stopped. Saved {len(records)} verified QNX records to {LOG_PATH}")
    finally:
        srv.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="RESQ-RT QNX 8.0 TCP-to-HTTPS Telemetry Bridge")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=8081)
    parser.add_argument("--api-url", default=API_URL)
    args = parser.parse_args()
    serve(args.host, args.port, args.api_url)
