# Devpost Submission Copy — QNX Global Hackathon

Copy and paste each section below directly into the corresponding field on the **Devpost** submission form.

---

## 1. Project Title
```text
RESQ-RT: Deterministic Edge Vision & Safety Telemetry Bench for QNX SDP 8.0
```

## 2. Elevator Pitch / Tagline (187 / 200 characters)
```text
Deterministic QNX SDP 8.0 priority scheduling paired with sub-millisecond PyTorch aerial CNN inference (0.41 ms/sample) and a live safety telemetry bench for search-and-rescue drones.
```

## 3. Built With (Tags)
```text
qnx, qnx-sdp-8.0, python, pytorch, fastapi, react, typescript, tailwindcss, recharts, huggingface, computer-vision, edge-ai, real-time-systems
```

## 4. Try It Out Links
* **GitHub Repository:** `https://github.com/MENSTRUE/RESQ-RT`
* **Live API Gateway (Swagger UI):** `https://syaefur-resq-rt-api.hf.space/docs`
* **Hugging Face Space:** `https://huggingface.co/spaces/syaefur/resq-rt-api`
* **Live Telemetry Bench UI:** *(Paste your Vercel deployment URL here)*
* **Video Demo (YouTube Unlisted/Public):** *(Paste your YouTube link for `demo_resq_rt_final.mp4` here)*

---

## 5. Inspiration
In aerial Search and Rescue (SAR) operations, unmanned aerial vehicles (UAVs) run mixed-criticality tasks simultaneously: battery monitoring, GPS telemetry sync, diagnostic logging, and high-priority camera perception searching for stranded victims.

On standard general-purpose operating systems, routine background traffic competes with urgent vision frames in shared scheduling queues—introducing priority inversion and unbounded latency jitter when milliseconds matter most. Inspired by **QNX SDP 8.0's** microkernel architecture and preemptive real-time scheduling (`SCHED_FIFO`), we built **RESQ-RT** to unify deterministic priority tiering, sub-millisecond PyTorch edge classification (`0.4112 ms/sample`), and an auditable operator telemetry bench.

---

## 6. What It Does
**RESQ-RT** implements an end-to-end safety telemetry and edge vision workflow across three decoupled stages:

1. **Deterministic Priority Scheduling Model (QNX SDP 8.0 Target):**
   * Isolates sensor and telemetry events into three strict priority tiers: `PRIO_CRITICAL` (hard real-time victim/hazard alerts), `PRIO_HIGH` (elevated tracking telemetry), and `PRIO_NORMAL` (routine polling).
   * Prevents low-priority logging and polling workloads from delaying critical perception dispatches.
2. **Real-Time Aerial Vision Gateway (`POST /predict` & `POST /events`):**
   * Serves our trained PyTorch `LightweightCNN` checkpoint (`resq_rt_best.pt`, trained on 10 aerial classes from the RESQ dataset) via FastAPI on Hugging Face ZeroGPU.
   * Decodes real base64 aerial frames (`JPG`/`PNG`/`WEBP` or live `MP4` frame capture), executes an authentic PyTorch forward pass, and returns the predicted class label, class index, softmax confidence, and provenance tag (`kaggle_resq_rt_best_pt_image`).
3. **Industrial Safety Telemetry Console (React + TypeScript):**
   * **Safety Verdict Plate:** Displays live classification label, priority badge, softmax confidence, and measured gateway round-trip time (RTT).
   * **Sensor Frame & Classification HUD:** Lets operators upload real aerial frames (`Load Frame` / `Infer Frame`) and inspect live neural network predictions alongside the image.
   * **Priority Event Console & Live RTT Audit Log:** Dispatches `PRIO_CRITICAL`, `PRIO_HIGH`, and `PRIO_NORMAL` events (single-shot or continuous **Live Stream**), visualizing gateway RTT in a real-time bar chart and filterable audit table with a raw JSON payload inspector.
   * **Live Model Diagnostics & Verification Boundaries:** Queries `/debug/model` and `/model/metrics` live while explicitly surfacing `qnx_runtime_verified: false` and `verified_by_human: false` to keep cloud prototype benchmarking completely honest and distinguishable from hardware-in-the-loop QNX certification.

---

## 7. How We Built It
* **Aerial CNN Training (Kaggle CUDA):** Trained a compact 3-stage strided `LightweightCNN` (`128x128` RGB input, `BatchNorm2d`, `ReLU`, `AdaptiveAvgPool2d`, `Dropout(0.25)`) on the RESQ Aerial Actor dataset (`Actor001`–`Actor010`, `1,658` train / `353` validation samples), reaching `0.4112 ms` average inference per sample and `100.0%` validation accuracy (`1.0` macro F1) at epoch 10 (`resq_rt_best.pt`).
* **Inference Gateway (Python, FastAPI, PyTorch, Gradio, Hugging Face ZeroGPU):** Built `app.py` and `ai/detection/detector_baseline.py` to load `resq_rt_best.pt`, verify checkpoint integrity on startup with automatic `hf_hub_download` recovery, decode uploaded image frames with Pillow/OpenCV, and expose `/health`, `/model/metrics`, `/debug/model`, `/events`, and `/predict`.
* **Safety Telemetry Bench (React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide):** Engineered a zero-clutter, high-contrast industrial instrument UI (`VerdictPlate`, `VisionBench`, `EventConsole`, `TelemetryTable`, `ResqMascot`) backed by a strictly typed client (`resqApi.ts`) with `AbortController` timeout protection.

---

## 8. Challenges We Ran Into
1. **Moving from Tensor Stubs to Real Pixel Inference:** Our first `/events` prototype validated metadata and default tensors rather than real uploaded images. We engineered a dedicated JSON base64 `POST /predict` endpoint and wired `VisionBench.tsx` (`Load Frame` + `Infer Frame`) so every uploaded photo or video frame runs real PyTorch inference on its actual RGB pixels.
2. **Binary Checkpoint Integrity Across Git & Hugging Face Spaces:** Large `.pt` checkpoints can silently degrade into Git LFS ASCII pointer files on cold container startups. We added a startup size/header check in `app.py` that automatically fetches the verified binary `models/resq_rt_best.pt` via `hf_hub_download` if missing or stubbed.
3. **Avoiding Synthetic or Dishonest Telemetry:** Instead of hardcoding mock latencies, fake bounding boxes, or claiming physical QNX board execution from a cloud web container, we built explicit verification flags (`qnx_runtime_verified`, `verified_by_human`) and real `performance.now()` gateway RTT measurements directly into the UI.

---

## 9. Accomplishments That We're Proud Of
* **Sub-Millisecond Edge Footprint:** `0.4112 ms/sample` average inference time on `LightweightCNN`, proving that aerial classification can fit tight real-time budgets.
* **100% Live, Judge-Verifiable Pipeline:** Anyone can open the web bench or Swagger UI, upload an aerial photo, and verify real PyTorch classification, confidence scores, RTT latency, and raw JSON provenance in seconds.
* **Aerospace-Inspired Safety UX:** Clean industrial instrument design with instant visual hierarchy, priority color coding, live latency telemetry, and transparent verification boundaries.

---

## 10. What We Learned
* Designing for **QNX SDP 8.0** reframes edge AI engineering: fast inference alone is not enough without preemptive priority scheduling (`SCHED_FIFO`), bounded queues, and deterministic isolation between critical perception and routine telemetry.
* Surfacing raw JSON payloads, checkpoint provenance (`model_source`), and honest verification flags dramatically increases operator and judge confidence in safety-critical prototypes.

---

## 11. What's Next for RESQ-RT
1. **Hardware-in-the-Loop QNX SDP 8.0 Deployment:** Cross-compile the C/C++ priority dispatcher using QNX Momentics / `qcc` with native `SCHED_FIFO` threads and QNX `MsgSend`/`MsgReceive` IPC on a Raspberry Pi 4 / x86_64 QNX target, verifying deterministic preemption traces and transitioning `qnx_runtime_verified` to `true`.
2. **ONNX Runtime & INT8 Quantization:** Export `resq_rt_best.pt` (`onnx_exported: true`) for pure C++ inference inside a QNX resource manager without Python overhead.
3. **Multi-Sensor Aerial Fusion:** Fuse RGB vision frames with thermal IR feeds and MAVLink flight state over isolated QNX priority channels.
