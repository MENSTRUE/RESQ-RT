# RESQ-RT — Deterministic Edge Vision & Safety Telemetry Bench (QNX SDP 8.0)

[![Target RTOS](https://img.shields.io/badge/Target_RTOS-QNX_SDP_8.0_(SCHED__FIFO)-ff5722?style=flat-square)](#system-architecture)
[![Inference Engine](https://img.shields.io/badge/Inference-PyTorch_LightweightCNN-22c55e?style=flat-square)](#benchmark--model-metrics)
[![Live Gateway](https://img.shields.io/badge/API_Gateway-Hugging_Face_ZeroGPU-38bdf8?style=flat-square)](https://syaefur-resq-rt-api.hf.space/docs)
[![Track](https://img.shields.io/badge/Hackathon-QNX_Global_Hackathon-eab308?style=flat-square)](#)

> **In aerial Search and Rescue (SAR), milliseconds decide survival.**  
> **RESQ-RT** separates deterministic priority scheduling designed for **QNX SDP 8.0** from sub-millisecond PyTorch aerial vision inference (`LightweightCNN`, `0.4112 ms/sample`) and a real-time operator safety telemetry console.

---

## Live Links & Documentation Index

| Resource | Link / Path |
| :--- | :--- |
| **GitHub Repository** | `https://github.com/MENSTRUE/RESQ-RT` |
| **Live API Gateway (Swagger UI)** | `https://syaefur-resq-rt-api.hf.space/docs` |
| **Hugging Face Space** | `https://huggingface.co/spaces/syaefur/resq-rt-api` |
| **Devpost Submission Copy** | [`docs/DEVPOST_SUBMISSION.md`](docs/DEVPOST_SUBMISSION.md) |
| **System Architecture Spec** | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| **REST API Reference** | [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md) |
| **Benchmark & Verification Boundary** | [`docs/BENCHMARK_AND_VERIFICATION.md`](docs/BENCHMARK_AND_VERIFICATION.md) |
| **Demo Walkthrough & Judge Playbook** | [`docs/DEMO_WALKTHROUGH_AND_PITCH.md`](docs/DEMO_WALKTHROUGH_AND_PITCH.md) |
| **QNX SDP 8.0 HIL Deployment Roadmap** | [`docs/QNX_DEPLOYMENT_ROADMAP.md`](docs/QNX_DEPLOYMENT_ROADMAP.md) |

---

## The Problem

Autonomous Search and Rescue (SAR) drones execute mixed-criticality workloads simultaneously: battery polling, GPS heartbeats, telemetry logging, and high-priority aerial camera frames searching for stranded individuals.

On general-purpose, best-effort operating systems:
1. **Shared FIFO Queue Contention:** Routine telemetry and background I/O share queues with urgent perception frames.
2. **Priority Inversion & Unbounded Jitter:** Low-priority traffic stalls life-critical victim detections when compute or links saturate.
3. **Opaque Edge AI Output:** Without real-time model provenance, confidence visibility, and verification flags, rescue operators cannot audit automated alerts.

---

## System Architecture

RESQ-RT isolates hard real-time priority scheduling from neural inference and operator inspection across three decoupled stages:

```text
+-----------------------------------+      +------------------------------------+      +-------------------------------------+
|     STAGE 01 // QNX SDP 8.0       |      |    STAGE 02 // INFERENCE GATEWAY   |      |    STAGE 03 // OPERATOR BENCH UI    |
|  Deterministic Priority Edge Node | ---> |   FastAPI + PyTorch LightweightCNN | ---> |  React + TypeScript Telemetry HUD   |
|                                   |      |                                    |      |                                     |
|  - Preemptive SCHED_FIFO lanes    |      |  - Trained checkpoint:             |      |  - Safety Verdict Plate             |
|  - 1. PRIO_CRITICAL (Hard RT)     |      |    models/resq_rt_best.pt          |      |  - Real Frame Upload (POST /predict)|
|  - 2. PRIO_HIGH     (Elevated)    |      |  - 10 aerial classes (128x128 RGB)  |      |  - Live RTT Chart & Audit Table     |
|  - 3. PRIO_NORMAL   (Polling)     |      |  - 0.4112 ms avg inference/sample  |      |  - Raw JSON & Verification Flags    |
+-----------------------------------+      +------------------------------------+      +-------------------------------------+
```

---

## Key Capabilities

* **Real Aerial Image Classification (`POST /predict`):** Upload any aerial dataset image (`JPG`/`PNG`/`WEBP`) or `MP4` video frame via **Load Frame** / **Infer Frame**; raw pixels are decoded on the gateway and run directly through `resq_rt_best.pt` (`model_source: "kaggle_resq_rt_best_pt_image"`).
* **QNX Priority Tier Console (`POST /events`):** Dispatch `PRIO_CRITICAL`, `PRIO_HIGH`, and `PRIO_NORMAL` events manually or via continuous **Live Stream**, plotting round-trip gateway latency (RTT) in real time.
* **Safety Verdict Plate & Raw Tensor Payload Inspector:** High-contrast industrial instrument readout displaying predicted class, softmax confidence, sequence ID, measured RTT, and exact server JSON output.
* **Live Model Diagnostics (`/debug/model` & `/model/metrics`):** Inspects active checkpoint loading status, PyTorch availability, dataset metadata, and validation scores directly from the live server.
* **Honest Engineering Verification Boundary:** Every API payload and UI readout surfaces `qnx_runtime_verified` and `verified_by_human` explicitly so cloud prototype runs are never misrepresented as hardware-in-the-loop QNX board certification.

---

## Benchmark & Model Metrics

All metrics below are served directly by `GET /model/metrics` from the trained `models/resq_rt_best.pt` artifact:

| Metric | Value | Source / Details |
| :--- | :--- | :--- |
| **Model Architecture** | `LightweightCNN` | 3-stage strided `Conv2d` + `BatchNorm2d` + `AdaptiveAvgPool2d` |
| **Input Resolution** | `128 x 128 RGB` | Float32 tensor normalized to `[0.0, 1.0]` |
| **Classes** | `10` (`Actor001`–`Actor010`) | RESQ Aerial Actor Dataset (`1,658` train / `353` val) |
| **Validation Accuracy** | `100.0%` (`1.0`) | Best epoch: `10` (`best_val_loss: 0.2996`) |
| **Macro F1 Score** | `1.0` | Validation & test split evaluation |
| **Avg Inference Latency** | `0.4112 ms / sample` | NVIDIA CUDA (`kaggle_notebook`) |
| **QNX Runtime Verified** | `false` | Explicitly tracked (`research prototype`) |

---

## Local Quickstart

### 1. Backend Gateway (FastAPI + PyTorch)
```bash
pip install -r requirements.txt
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

### 2. Frontend Telemetry Bench (React + Vite + TypeScript)
```bash
cd frontend
npm install
npm run dev
```
Configure `VITE_API_BASE_URL` in `frontend/.env` to target either `http://127.0.0.1:8000` or the live Hugging Face gateway (`https://syaefur-resq-rt-api.hf.space`).

---

## Repository Layout

```text
RESQ-RT/
├── ai/
│   └── detection/
│       └── detector_baseline.py      # PyTorch LightweightCNN / ResidualMLP + run_image_inference()
├── backend/
│   └── app/
│       └── main.py                   # Core FastAPI endpoints (/health, /model/metrics, /events)
├── frontend/
│   └── src/
│       ├── components/               # VerdictPlate, VisionBench, EventConsole, TelemetryTable, ResqMascot
│       ├── services/resqApi.ts       # Typed REST client (/predict, /events, /debug/model, /model/metrics)
│       ├── types/api.ts              # Strict TypeScript API schemas
│       └── App.tsx                   # Main Telemetry Bench, Diagnostics & QNX 8.0 Spec views
├── docs/                             # Full Devpost copy, architecture, API, benchmark & QNX roadmap docs
├── app.py                            # Hugging Face ZeroGPU + FastAPI entrypoint (mounts POST /predict)
└── README.md
```
