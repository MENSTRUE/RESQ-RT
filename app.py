import spaces
import gradio as gr
import uvicorn
from backend.app.main import app


@spaces.GPU
def ping_gpu():
    return "RESQ-RT ZeroGPU Ready"


with gr.Blocks() as demo:
    gr.Markdown("## RESQ-RT Gateway API")
    btn = gr.Button("Check GPU")
    out = gr.Textbox()
    btn.click(ping_gpu, outputs=out)


app = gr.mount_gradio_app(app, demo, path="/ui")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=7860)
