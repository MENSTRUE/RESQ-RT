from dataclasses import dataclass, asdict

try:
    from fastapi import FastAPI
    from pydantic import BaseModel

    HAS_FASTAPI = True
except ModuleNotFoundError:
    FastAPI = None
    BaseModel = object
    HAS_FASTAPI = False


@dataclass
class EventIn(BaseModel):
    seq_id: int
    priority: str = "PRIO_CRITICAL"
    confidence: float = 0.85

    def to_dict(self) -> dict:
        if hasattr(self, "model_dump"):
            return self.model_dump()
        return asdict(self)


def health() -> dict:
    return {
        "status": "ok",
        "fastapi_installed": HAS_FASTAPI,
        "qnx_runtime_verified": False,
    }


def ingest_event(ev: EventIn) -> dict:
    return {
        "accepted": True,
        "event": ev.to_dict(),
        "verified_by_human": False,
    }


app = FastAPI(title="RESQ-RT Gateway API", version="0.1.0") if HAS_FASTAPI else None
if app is not None:
    app.add_api_route("/health", health, methods=["GET"])
    app.add_api_route("/events", ingest_event, methods=["POST"])
