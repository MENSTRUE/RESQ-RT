from dataclasses import dataclass, asdict
from pathlib import Path
import json

try:
    from fastapi import FastAPI
    from pydantic import BaseModel

    HAS_FASTAPI = True
except ModuleNotFoundError:
    FastAPI = None
    BaseModel = object
    HAS_FASTAPI = False


METRICS_PATH = Path(__file__).resolve().parents[2] / "reports" / "experiments" / "metrics.json"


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
    return {
        "accepted": True,
        "event": ev.to_dict(),
        "verified_by_human": False,
    }


app = FastAPI(title="RESQ-RT Gateway API", version="0.2.0") if HAS_FASTAPI else None
if app is not None:
    app.add_api_route("/health", health, methods=["GET"])
    app.add_api_route("/model/metrics", model_metrics, methods=["GET"])
    app.add_api_route("/events", ingest_event, methods=["POST"])
