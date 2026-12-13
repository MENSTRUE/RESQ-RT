import spaces
import gradio as gr
from fastapi import APIRouter
from backend.app.main import health, model_metrics, ingest_event


@spaces.GPU
def ping_gpu():
    return "RESQ-RT ZeroGPU Ready"


with gr.Blocks() as demo:
    gr.Markdown("## RESQ-RT Gateway API")
    btn = gr.Button("Check GPU")
    out = gr.Textbox()
    btn.click(ping_gpu, outputs=out)


api_router = APIRouter()
api_router.add_api_route("/health", health, methods=["GET"])
api_router.add_api_route("/model/metrics", model_metrics, methods=["GET"])
api_router.add_api_route("/events", ingest_event, methods=["POST"])

if __name__ == "__main__":
    fastapi_app, _, _ = demo.launch(
        server_name="0.0.0.0",
        ssr_mode=False,
        prevent_thread_lock=True,
    )
    fastapi_app.router.routes = api_router.routes + fastapi_app.router.routes
    demo.block_thread()
