# RESQ-RT System Architecture & Deterministic Design

## 1. Design Philosophy
In safety-critical Search and Rescue (SAR) robotics, failure occurs not only from misclassifications, but from **scheduling non-determinism**—when routine telemetry or logging starves an urgent detection frame past its deadline. RESQ-RT separates the architecture into three isolated planes:

1. **Deterministic Control & Priority Plane (QNX SDP 8.0 Target Model)**
2. **Stateless Neural Inference Plane (FastAPI + PyTorch Gateway)**
3. **Operator Observability & Audit Plane (React + TypeScript Telemetry Bench)**

---

## 2. End-to-End Architecture Diagram

```mermaid
flowchart LR
    subgraph EDGE["STAGE 01 // QNX SDP 8.0 Edge Node (Target)"]
        CAM["Aerial Camera / Sensor Frame"] --> DISP["QNX Priority Dispatcher"]
        DISP -->|"PRIO 60 (SCHED_FIFO)"| P1["PRIO_CRITICAL Lane"]
        DISP -->|"PRIO 40 (SCHED_FIFO)"| P2["PRIO_HIGH Lane"]
        DISP -->|"PRIO 20 (SCHED_RR)"| P3["PRIO_NORMAL Lane"]
    end

    subgraph GW["STAGE 02 // FastAPI + PyTorch Gateway (ZeroGPU)"]
        API["POST /predict & POST /events"] --> DEC["Base64 -> RGB 128x128 [0..1]"]
        DEC --> CNN["LightweightCNN (resq_rt_best.pt)"]
        CNN --> PROBS["Softmax -> Label, Index, Confidence"]
    end

    subgraph UI["STAGE 03 // Safety Telemetry Bench (React + TS)"]
        VP["Safety Verdict Plate"]
        HUD["Sensor Frame & Classification HUD"]
        RTT["Live RTT Chart & Sequence Audit Log"]
        DIAG["Model Diagnostics (/debug/model)"]
    end

    P1 --> API
    P2 --> API
    P3 --> API
    PROBS --> VP
    PROBS --> HUD
    PROBS --> RTT
    GW --> DIAG
```

---

## 3. QNX SDP 8.0 Priority Scheduling Specification

| Priority Class | QNX Scheduling Policy | Relative Priority | Workload Scope | Preemption Guarantee |
| :--- | :--- | :--- | :--- | :--- |
| `PRIO_CRITICAL` | `SCHED_FIFO` | High (`60`) | Victim/actor visual detection, immediate hazard alerts | Immediately preempts `PRIO_HIGH` and `PRIO_NORMAL` threads |
| `PRIO_HIGH` | `SCHED_FIFO` | Medium (`40`) | Active subject tracking updates, geofence telemetry | Preempts `PRIO_NORMAL`; yields only to `PRIO_CRITICAL` |
| `PRIO_NORMAL` | `SCHED_RR` | Base (`20`) | Heartbeat polling, battery stats, routine diagnostics | Executes only when higher-priority lanes are idle |

---

## 4. Neural Network Architecture (`LightweightCNN`)

Implemented in `ai/detection/detector_baseline.py`:

```text
Input Tensor: (1, 3, 128, 128)  [RGB float32 scaled to 0.0 .. 1.0]
  ├── Conv2d(3 -> 32, kernel=3, stride=2, pad=1) + BatchNorm2d(32) + ReLU   -> (1, 32, 64, 64)
  ├── Conv2d(32 -> 64, kernel=3, stride=2, pad=1) + BatchNorm2d(64) + ReLU  -> (1, 64, 32, 32)
  ├── Conv2d(64 -> 128, kernel=3, stride=2, pad=1) + BatchNorm2d(128) + ReLU-> (1, 128, 16, 16)
  ├── AdaptiveAvgPool2d(1) + Flatten()                                      -> (1, 128)
  ├── Dropout(p=0.25)
  └── Linear(128 -> 10) + Softmax(dim=-1)                                   -> (predicted_class_idx, confidence)
```

* **Fallback Support:** `detector_baseline.py` also includes `_ResidualMLP` for tabular/feature modalities and an explicit `evaluate_frame_stub` fallback that sets `model_source: "baseline_stub"` if PyTorch weights are absent, ensuring silent failures never occur.

---

## 5. Resilience, Integrity & Observability

1. **Startup Checkpoint Integrity Guard (`app.py`):** Checks whether `models/resq_rt_best.pt` exists, exceeds `10 KB`, and is not a Git LFS ASCII pointer (`b"version "`). If corrupted or missing, automatically downloads the verified checkpoint via `hf_hub_download`.
2. **Dual Image Decoding Pipeline (`run_image_inference`):** Uses `Pillow` (`PIL.Image`) as primary RGB decoder with `OpenCV` (`cv2.imdecode`) as automatic fallback.
3. **Frontend Timeout & Fault Isolation (`resqApi.ts`):** Uses `AbortController` (`20,000 ms` timeout) and updates the `ONLINE / CHECKING / OFFLINE` status badge and `UNIT-08` mascot state cleanly on network faults.
4. **Transparent Verification Flags:** Every API response carries `qnx_runtime_verified` and `verified_by_human` so operators always know the exact verification boundary.
