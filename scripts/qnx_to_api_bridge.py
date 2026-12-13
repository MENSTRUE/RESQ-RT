import json
import sys
import urllib.request

API_URL = "https://syaefur-resq-rt-api.hf.space/events"

def forward_line(line: str) -> None:
    line = line.strip()
    if not line.startswith("{"):
        return
    ev = json.loads(line)
    payload = json.dumps({
        "seq_id": ev["seq_id"],
        "priority": ev["priority"],
        "confidence": ev["confidence"],
    }).encode("utf-8")
    req = urllib.request.Request(
        API_URL,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        res = json.loads(resp.read().decode("utf-8"))
        inf = res.get("inference", {})
        print(
            f"[{ev.get('runtime')}] seq=#{ev['seq_id']} {ev['priority']} "
            f"(dispatch={ev.get('dispatch_ns')}ns) -> "
            f"{inf.get('predicted_label')} ({inf.get('model_source')})"
        )

if __name__ == "__main__":
    for raw in sys.stdin:
        forward_line(raw)
