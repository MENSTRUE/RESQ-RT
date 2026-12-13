import base64
from pathlib import Path
import shutil
from huggingface_hub import hf_hub_download
import spaces
import gradio as gr
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.app.main import health, model_metrics, ingest_event
from ai.detection.detector_baseline import load_checkpoint_info, run_image_inference

ckpt = Path(__file__).resolve().parent / "models" / "resq_rt_best.pt"
if not ckpt.exists() or ckpt.stat().st_size < 10_000 or ckpt.read_bytes()[:8] == b"version ":
    downloaded = hf_hub_download(
        repo_id="syaefur/resq-rt-api",
        repo_type="space",
        filename="models/resq_rt_best.pt",
        force_download=True,
    )
    ckpt.parent.mkdir(parents=True, exist_ok=True)
    if ckpt.exists() or ckpt.is_symlink():
        ckpt.unlink()
    shutil.copy2(downloaded, ckpt)


@spaces.GPU
def ping_gpu():
    return "RESQ-RT ZeroGPU Ready"


with gr.Blocks() as demo:
    gr.Markdown("## RESQ-RT Gateway API")
    btn = gr.Button("Check GPU")
    out = gr.Textbox()
    btn.click(ping_gpu, outputs=out)


class PredictRequest(BaseModel):
    image_base64: str
    seq_id: int = 1
    priority: str = "PRIO_CRITICAL"
    filename: str = "frame.jpg"


def predict_image(req: PredictRequest):
    try:
        raw_b64 = req.image_base64.split(",", 1)[-1]
        image_bytes = base64.b64decode(raw_b64)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid base64 image: {exc}")

    inference = run_image_inference(
        image_bytes=image_bytes,
        seq_id=req.seq_id,
        priority=req.priority,
    )
    return {
        "accepted": True,
        "filename": req.filename,
        "event": {
            "seq_id": req.seq_id,
            "priority": req.priority,
            "confidence": inference.get("confidence", 0.0),
        },
        "inference": inference,
    }


api_router = APIRouter()
api_router.add_api_route("/health", health, methods=["GET"])
api_router.add_api_route("/model/metrics", model_metrics, methods=["GET"])
api_router.add_api_route("/events", ingest_event, methods=["POST"])
api_router.add_api_route("/debug/model", lambda: load_checkpoint_info(), methods=["GET"])
api_router.add_api_route("/predict", predict_image, methods=["POST"])

if __name__ == "__main__":
    fastapi_app, _, _ = demo.launch(
        server_name="0.0.0.0",
        ssr_mode=False,
        prevent_thread_lock=True,
    )
    fastapi_app.router.routes = api_router.routes + fastapi_app.router.routes
    demo.block_thread()