# Devpost Submission Copy — QNX Global Hackathon

Copy and paste each section below directly into the corresponding field on your **Devpost** submission form.

---

## 1. Project Title
```text
RESQ-RT: Deterministic QNX SDP 8.0 Edge Vision & Safety Telemetry Bench
```

## 2. Elevator Pitch / Tagline (191 / 200 chars)
```text
Native QNX SDP 8.0 priority dispatcher (MsgSend, SCHED_FIFO, ClockCycles) paired with 0.41 ms PyTorch aerial CNN inference and a live safety telemetry bench for search-and-rescue drones.
```

## 3. Target Track & Bonus Prizes to Select on Devpost
* **Main Category:** `Robotics & Medical`
* **Bonus Prize #1:** `Best Use of QNX-Specific Technologies` (Highlight `qnx_edge/src/resq_rt_qnx.c`: `ChannelCreate`, `MsgSend`/`MsgReceive`/`MsgReply`, `SCHED_FIFO`, `ClockCycles()`)
* **Bonus Prize #2:** `Best Codelab / Tutorial` -> Link: `https://github.com/MENSTRUE/RESQ-RT/blob/main/docs/CODELAB_QNX8_EDGE_VISION.md`

## 4. Built With (Tags)
```text
qnx, qnx-sdp-8.0, c, posix, qemu, python, pytorch, fastapi, react, typescript, tailwindcss, huggingface, computer-vision, edge-ai, real-time-systems
```

## 5. Try It Out Links
* **GitHub Repository (MIT Licensed):** `https://github.com/MENSTRUE/RESQ-RT`
* **Codelab / Tutorial:** `https://github.com/MENSTRUE/RESQ-RT/blob/main/docs/CODELAB_QNX8_EDGE_VISION.md`
* **Live API Gateway (Swagger UI):** `https://syaefur-resq-rt-api.hf.space/docs`
* **Live Telemetry Bench UI:** *(Paste your Vercel URL here)*
* **Public YouTube Video Demo (<3 min):** *(Paste your PUBLIC YouTube URL here — must be Public, not Unlisted!)*

---

## 6. Inspiration
In aerial Search and Rescue (SAR), autonomous drones juggle mixed-criticality tasks simultaneously: routine battery polling, GPS sync, diagnostic logs, and urgent visual detection of stranded victims. On general-purpose operating systems, background tasks contend for shared queues—causing priority inversion and unbounded latency jitter when milliseconds decide survival.

We built **RESQ-RT** to harness **QNX SDP 8.0's** deterministic microkernel IPC and preemptive real-time scheduling alongside a sub-millisecond PyTorch aerial vision model (`0.4112 ms/sample`) and an auditable operator telemetry bench.

---

## 7. What It Does
**RESQ-RT** implements a three-stage deterministic edge vision and safety telemetry pipeline:

1. **Native QNX SDP 8.0 Edge Priority Dispatcher (`qnx_edge/src/resq_rt_qnx.c`):**
   * Cross-compiled with `qcc` for **QEMU `x86_64`** and **Raspberry Pi 4 (`aarch64le`)** via `qnx_edge/Makefile`.
   * Uses native QNX Neutrino synchronous IPC (**`ChannelCreate`**, **`ConnectAttach`**, **`MsgSend`**, **`MsgReceive`**, **`MsgReply`**) with priority inheritance.
   * Runs three explicit real-time producer lanes: `PRIO_CRITICAL` (`SCHED_FIFO`, priority 60), `PRIO_HIGH` (`SCHED_FIFO`, priority 40), and `PRIO_NORMAL` (`SCHED_RR`, priority 20).
   * Measures exact microsecond IPC dispatch latency via hardware **`ClockCycles()`** and `SYSPAGE_ENTRY(qtime)->cycles_per_sec`, forwarding live JSON events via `qnx_edge/qnx_bridge.py` (`10.0.2.2:8081`) to our cloud gateway.
2. **Real-Time Aerial Vision Gateway (`POST /predict` & `POST /events`):**
   * Serves our trained PyTorch `LightweightCNN` checkpoint (`models/resq_rt_best.pt`, trained across 10 aerial actor classes on the RESQ dataset) via FastAPI on Hugging Face ZeroGPU.
   * Decodes uploaded aerial images (`JPG`/`PNG`/`MP4` frame capture) and executes authentic pixel-level neural network inference (`model_source: "kaggle_resq_rt_best_pt_image"`).
3. **Industrial Safety Telemetry Bench (React + TypeScript):**
   * Displays live classification verdicts on the **Safety Verdict Plate**, visual frame context in the **Sensor Frame & Classification HUD**, interactive priority testing in the **Priority Event Console**, live **Gateway RTT** bar charts, raw JSON payload inspection, and live **Model Diagnostics** (`/debug/model` and `/model/metrics`).

---

## 8. How We Built It
* **QNX SDP 8.0 Native Edge Node (C, QNX Neutrino APIs, `qcc`):** Authored `qnx_edge/src/resq_rt_qnx.c`, `qnx_edge/Makefile`, and `qnx_edge/run_in_qnx.sh` to run deterministic priority scheduling and hardware cycle timing on QNX SDP 8.0 (`QEMU x86_64` / `aarch64le`), plus `qnx_edge/qnx_bridge.py` for QEMU-to-HTTPS telemetry relay.
* **Aerial Vision Model (PyTorch on Kaggle CUDA):** Trained a compact 3-block strided `LightweightCNN` (`128x128` RGB, `BatchNorm2d`, `AdaptiveAvgPool2d`) on `1,658` train / `353` validation aerial frames (`Actor001`–`Actor010`), reaching `0.4112 ms/sample` average inference latency and `100.0%` validation accuracy (`1.0` macro F1) at epoch 10.
* **Gateway & Telemetry UI (FastAPI, ZeroGPU, React 18, TypeScript, Tailwind CSS, Recharts):** Built a fault-tolerant FastAPI gateway with automatic `hf_hub_download` checkpoint integrity recovery (`app.py`) and an aerospace-inspired telemetry console with explicit engineering verification boundaries.

---

## 9. Challenges We Ran Into
1. **Bridging QNX QEMU to HTTPS Cloud Inference Without TLS Bloat:** Keeping the QNX edge binary ultra-lean (zero heavy TLS dependencies) while still feeding the hosted Hugging Face HTTPS gateway required separating concerns: the QNX binary streams newline-delimited JSON over lightweight POSIX TCP sockets (`-lsocket`) to a host relay (`qnx_bridge.py`), preserving microsecond determinism inside the QNX dispatcher loop.
2. **Eliminating Synthetic Stubs for Real Pixel Inference:** Upgraded the backend and React HUD (`Load Frame` / `Infer Frame`) with a dedicated base64 `POST /predict` endpoint so uploaded aerial frames run real PyTorch tensor classification rather than stubbed responses.
3. **Checkpoint Integrity Across Git & Hugging Face Spaces:** Added an automatic startup check in `app.py` to detect Git LFS pointer stubs and restore the verified `resq_rt_best.pt` weights via `hf_hub_download`.

---

## 10. Accomplishments That We're Proud Of
* **Authentic QNX-Specific Architecture:** Directly utilizes QNX microkernel message passing (`MsgSend`/`MsgReceive`/`MsgReply`), `SCHED_FIFO` priority lanes, and `ClockCycles()` timing—complete with a reproducible 30-minute Codelab (`docs/CODELAB_QNX8_EDGE_VISION.md`).
* **Sub-Millisecond Aerial Vision Footprint:** `0.4112 ms/sample` average inference latency on `LightweightCNN`.
* **100% Live, Transparent Telemetry:** Judges can upload real aerial images on the live web console and audit raw JSON responses, checkpoint health, and honest verification flags in real time.

---

## 11. What We Learned
* Designing for **QNX SDP 8.0** proves that AI speed alone is not enough—synchronous IPC with priority inheritance and strict `SCHED_FIFO` preemption are essential so critical detections never stall behind routine drone telemetry.
* Separating the hard real-time QNX IPC loop from network serialization keeps worst-case dispatch latency in the microsecond range.

---

## 12. What's Next for RESQ-RT
1. **ONNX Runtime / INT8 On-Target QNX Execution:** Export `resq_rt_best.pt` to ONNX for zero-Python C++ inference directly inside a QNX SDP 8.0 resource manager on Raspberry Pi 4.
2. **Tiled High-Altitude ROI Cropping:** Add sliding-window ROI preprocessing before `128x128` classification to boost recall on very small high-altitude aerial targets.
3. **QNX System Profiler (`tracelogger`) CI Traces:** Automate kernel trace capture verifying zero priority inversion under 100% synthetic `PRIO_NORMAL` load saturation.
