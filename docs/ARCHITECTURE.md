# RESQ-RT System Architecture & QNX SDP 8.0 IPC Design

## 1. Three-Plane Deterministic Separation
RESQ-RT decouples safety-critical robotics into three isolated planes so heavy network I/O or UI rendering never blocks real-time priority scheduling:

1. **Deterministic Edge Plane (QNX SDP 8.0 — `qnx_edge/src/resq_rt_qnx.c`)**
2. **Stateless Neural Inference Plane (FastAPI + PyTorch — `app.py` & `detector_baseline.py`)**
3. **Operator Observability Plane (React + TypeScript — `frontend/src/`)**

---

## 2. QNX Neutrino Synchronous IPC & Bridge Flow

```mermaid
sequenceDiagram
    participant C as PRIO_CRITICAL (SCHED_FIFO 60)
    participant N as PRIO_NORMAL (SCHED_RR 20)
    participant D as QNX Dispatcher (ChannelCreate)
    participant B as Host Bridge (qnx_bridge.py)
    participant G as FastAPI + PyTorch (resq_rt_best.pt)
    participant U as Telemetry Bench UI

    Note over C,D: ClockCycles() start timestamp
    N->>D: MsgSend(PRIO_NORMAL)
    C->>D: MsgSend(PRIO_CRITICAL) [Preempts!]
    D->>D: MsgReceive() + ClockCycles() delta (us)
    D-->>C: MsgReply(EOK) [Immediate unblock]
    D->>B: TCP JSON (10.0.2.2:8081)
    B->>G: HTTPS POST /events
    G->>U: Verdict Plate + RTT Chart + Audit Log
```

---

## 3. QNX SDP 8.0 Thread Priority Table

| Thread Role | Policy | Priority | QNX Mechanism | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `dispatcher_thread` | `SCHED_FIFO` | `61` | `ChannelCreate` / `MsgReceive` / `MsgReply` | Services incoming IPC immediately with priority inheritance |
| `PRIO_CRITICAL` producer | `SCHED_FIFO` | `60` | `ConnectAttach` / `MsgSend` + `ClockCycles` | Hard real-time victim/hazard alerts |
| `PRIO_HIGH` producer | `SCHED_FIFO` | `40` | `ConnectAttach` / `MsgSend` + `ClockCycles` | Elevated active-tracking telemetry |
| `PRIO_NORMAL` producer | `SCHED_RR` | `20` | `ConnectAttach` / `MsgSend` + `ClockCycles` | Routine battery & heartbeat polling |

---

## 4. Neural Network Architecture (`LightweightCNN`)

Implemented in `ai/detection/detector_baseline.py`:
* **Input:** `(1, 3, 128, 128)` RGB float32 scaled to `[0.0, 1.0]`
* **Conv Block 1:** `Conv2d(3 -> 32, k=3, s=2, p=1)` + `BatchNorm2d(32)` + `ReLU`
* **Conv Block 2:** `Conv2d(32 -> 64, k=3, s=2, p=1)` + `BatchNorm2d(64)` + `ReLU`
* **Conv Block 3:** `Conv2d(64 -> 128, k=3, s=2, p=1)` + `BatchNorm2d(128)` + `ReLU`
* **Head:** `AdaptiveAvgPool2d(1)` + `Flatten()` + `Dropout(0.25)` + `Linear(128 -> 10)` + `Softmax`
