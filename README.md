# RESQ-RT — Deterministic Edge Vision & Safety Telemetry Bench (QNX SDP 8.0)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](LICENSE)
[![QNX Target](https://img.shields.io/badge/QNX_SDP-8.0_(QEMU_x86__64_%7C_ARM64)-ff5722?style=flat-square)](qnx_edge/src/resq_rt_qnx.c)
[![Inference](https://img.shields.io/badge/PyTorch-LightweightCNN_(0.41ms)-22c55e?style=flat-square)](docs/BENCHMARK_AND_VERIFICATION.md)
[![Live API](https://img.shields.io/badge/API_Gateway-Hugging_Face_ZeroGPU-38bdf8?style=flat-square)](https://syaefur-resq-rt-api.hf.space/docs)

> **In aerial Search and Rescue (SAR), milliseconds decide survival.**  
> **RESQ-RT** combines a native **QNX SDP 8.0** deterministic priority dispatcher (`ChannelCreate`, `MsgSend`/`MsgReceive`/`MsgReply`, `SCHED_FIFO`, `ClockCycles`) with sub-millisecond PyTorch aerial vision inference (`LightweightCNN`, `0.4112 ms/sample`) and a live React + TypeScript safety telemetry console.

---

## QNX SDP 8.0 Implementation Summary (For Judges)

| Field | Specification |
| :--- | :--- |
| **QNX Version** | **QNX SDP 8.0** (QNX Neutrino RTOS) |
| **Supported Targets** | **QEMU `x86_64`** (default) and **Raspberry Pi 4 (`aarch64le`)** |
| **Toolchain & Build** | `qcc` (`-Vgcc_ntox86_64` / `-Vgcc_ntoaarch64le`) via [`qnx_edge/Makefile`](qnx_edge/Makefile) |
| **QNX-Specific APIs Used** | `ChannelCreate()`, `ConnectAttach()`, `MsgSend()`, `MsgReceive()`, `MsgReply()`, `SCHED_FIFO`, `SCHED_RR`, `ClockCycles()`, `SYSPAGE_ENTRY(qtime)->cycles_per_sec` in [`qnx_edge/src/resq_rt_qnx.c`](qnx_edge/src/resq_rt_qnx.c) |
| **Step-by-Step Codelab** | [`docs/CODELAB_QNX8_EDGE_VISION.md`](docs/CODELAB_QNX8_EDGE_VISION.md) |
| **Open-Source License** | MIT License ([`LICENSE`](LICENSE)) |

---

## Live Links & Documentation Index

* **GitHub Repository:** `https://github.com/MENSTRUE/RESQ-RT`
* **Live Inference Gateway (Swagger / OpenAPI):** `https://syaefur-resq-rt-api.hf.space/docs`
* **Hugging Face Space:** `https://huggingface.co/spaces/syaefur/resq-rt-api`
* **Codelab Tutorial (Bonus Track):** [`docs/CODELAB_QNX8_EDGE_VISION.md`](docs/CODELAB_QNX8_EDGE_VISION.md)
* **Devpost Submission Copy:** [`docs/DEVPOST_SUBMISSION.md`](docs/DEVPOST_SUBMISSION.md)
* **System Architecture Spec:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
* **REST API Reference:** [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)
* **Benchmark & Verification Boundary:** [`docs/BENCHMARK_AND_VERIFICATION.md`](docs/BENCHMARK_AND_VERIFICATION.md)
* **Demo Walkthrough & Judge Playbook:** [`docs/DEMO_WALKTHROUGH_AND_PITCH.md`](docs/DEMO_WALKTHROUGH_AND_PITCH.md)

---

## System Architecture

```text
+----------------------------------------+     +------------------------------------+     +-------------------------------------+
|   STAGE 01 // QNX SDP 8.0 EDGE NODE    |     |   STAGE 02 // INFERENCE GATEWAY    |     |    STAGE 03 // OPERATOR BENCH UI    |
|    qnx_edge/src/resq_rt_qnx.c (qcc)    | --> |  FastAPI + PyTorch LightweightCNN  | --> |  React + TypeScript Telemetry HUD   |
|                                        |     |                                    |     |                                     |
|  - Native IPC: MsgSend / MsgReceive    |     |  - Checkpoint: resq_rt_best.pt     |     |  - Safety Verdict Plate             |
|  - SCHED_FIFO: PRIO_CRITICAL (60)      |     |  - POST /predict (real RGB pixels) |     |  - Load Frame -> Real CNN Inference |
|  - SCHED_FIFO: PRIO_HIGH     (40)      |     |  - POST /events (priority queue)   |     |  - Live RTT Chart & Audit Table     |
|  - SCHED_RR:   PRIO_NORMAL   (20)      |     |  - 0.4112 ms avg inference/sample  |     |  - Live Diagnostics & JSON Payload  |
|  - ClockCycles() microsecond telemetry |     |  - Host bridge: qnx_bridge.py      |     |  - Honest Verification Flags        |
+----------------------------------------+     +------------------------------------+     +-------------------------------------+
```

---

## Quickstart

### 1. Build & Run Native QNX SDP 8.0 Dispatcher (`qnx_edge/`)
```bash
source ~/qnx800/qnxsdp-env.sh
cd qnx_edge
make TARGET=x86_64
# Copy build/x86_64/resq_rt_qnx & run_in_qnx.sh into QNX 8.0 QEMU and execute:
#   ./run_in_qnx.sh 10.0.2.2 8081
```
Start the host bridge on your workstation to forward QNX QEMU events to the live FastAPI gateway:
```bash
python qnx_edge/qnx_bridge.py --port 8081
```

### 2. Run Backend Gateway Locally (FastAPI + PyTorch)
```bash
pip install -r requirements.txt
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

### 3. Run Frontend Telemetry Bench (React + Vite + TypeScript)
```bash
cd frontend
npm install
npm run dev
```

---

## Benchmark Summary (`models/resq_rt_best.pt`)

| Metric | Measured Value | Details |
| :--- | :--- | :--- |
| **Architecture** | `LightweightCNN` | 3-stage strided Conv2d + BatchNorm2d + AdaptiveAvgPool2d |
| **Input Resolution** | `128 x 128 RGB` | Normalized `[0.0, 1.0]` float32 tensor |
| **Target Classes** | `10` (`Actor001`–`Actor010`) | RESQ Aerial Actor Dataset (`1,658` train / `353` val) |
| **Validation Accuracy / Macro F1** | `100.0%` / `1.0` | Best epoch `10` (`val_loss: 0.2996`) |
| **Avg Inference Latency** | `0.4112 ms / sample` | Measured on NVIDIA CUDA (`kaggle_notebook`) |
| **QNX IPC Timing** | `ClockCycles()` (us) | Hardware cycle delta measured in `qnx_edge/src/resq_rt_qnx.c` |

---

## Repository Layout

```text
RESQ-RT/
├── LICENSE                           # MIT Open-Source License
├── qnx_edge/
│   ├── src/resq_rt_qnx.c             # Native QNX SDP 8.0 IPC + SCHED_FIFO + ClockCycles() node
│   ├── Makefile                      # QNX qcc cross-compiler build (x86_64 QEMU & aarch64le)
│   ├── run_in_qnx.sh                 # QNX target execution & uname/pidin verification runner
│   └── qnx_bridge.py                 # Host TCP-to-HTTPS bridge (QEMU 10.0.2.2:8081 -> FastAPI)
├── ai/detection/detector_baseline.py # PyTorch LightweightCNN & run_image_inference()
├── backend/app/main.py               # FastAPI core endpoints (/health, /model/metrics, /events)
├── frontend/src/                     # React + TypeScript Telemetry Bench & Vision HUD
├── docs/
│   ├── CODELAB_QNX8_EDGE_VISION.md   # Full Codelab / Tutorial (Bonus Prize Track)
│   ├── DEVPOST_SUBMISSION.md         # Copy-paste Devpost submission form text
│   ├── ARCHITECTURE.md               # System & QNX IPC sequence architecture
│   ├── API_REFERENCE.md              # Full REST API schemas & examples
│   ├── BENCHMARK_AND_VERIFICATION.md # Training benchmarks & honest verification boundary
│   └── DEMO_WALKTHROUGH_AND_PITCH.md # Pitch video timestamp guide & Judge Playbook
└── app.py                            # Hugging Face ZeroGPU + FastAPI entrypoint (POST /predict)
```
