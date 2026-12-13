from dataclasses import dataclass, asdict
from pathlib import Path
import json
import sys

try:
    from fastapi import FastAPI
    from pydantic import BaseModel

    HAS_FASTAPI = True
except ModuleNotFoundError:
    FastAPI = None
    BaseModel = object
    HAS_FASTAPI = False


ROOT_DIR = Path(__file__).resolve().parents[2]
METRICS_PATH = ROOT_DIR / "reports" / "experiments" / "metrics.json"
if str(ROOT_DIR / "ai" / "detection") not in sys.path:
    sys.path.insert(0, str(ROOT_DIR / "ai" / "detection"))

from detector_baseline import run_tensor_inference


if HAS_FASTAPI:
    class EventIn(BaseModel):
        seq_id: int
        priority: str = "PRIO_CRITICAL"
        confidence: float = 0.85

        def to_dict(self) -> dict:
            return self.model_dump()
else:
    @dataclass
    class EventIn:
        seq_id: int
        priority: str = "PRIO_CRITICAL"
        confidence: float = 0.85

        def to_dict(self) -> dict:
            return asdict(self)


def health() -> dict:
    return {
        "status": "ok",
        "fastapi_installed": HAS_FASTAPI,
        "qnx_runtime_verified": False,
        "verified_by_human": False,
    }


def model_metrics() -> dict:
    if not METRICS_PATH.exists():
        return {"available": False, "qnx_runtime_verified": False, "verified_by_human": False}
    data = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    data["available"] = True
    data["qnx_runtime_verified"] = False
    data["verified_by_human"] = False
    return data


def ingest_event(ev: EventIn) -> dict:
    ev_dict = ev.to_dict()
    infer = run_tensor_inference(
        seq_id=int(ev_dict["seq_id"]),
        priority=str(ev_dict.get("priority", "PRIO_CRITICAL")),
    )
    return {
        "accepted": True,
        "event": ev_dict,
        "inference": infer,
        "qnx_runtime_verified": False,
        "verified_by_human": False,
    }


app = FastAPI(title="RESQ-RT Gateway API", version="0.3.0") if HAS_FASTAPI else None
if app is not None:
    app.add_api_route("/health", health, methods=["GET"])
    app.add_api_route("/model/metrics", model_metrics, methods=["GET"])
    app.add_api_route("/events", ingest_event, methods=["POST"])
