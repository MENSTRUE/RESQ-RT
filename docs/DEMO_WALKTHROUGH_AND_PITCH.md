# 93-Second Pitch Video Walkthrough & Judge Testing Playbook

## 1. Pitch Video Breakdown (`demo_resq_rt_final.mp4` — `01:33`)

| Timestamp | Act / Chapter | What Is Shown on Screen |
| :--- | :--- | :--- |
| `00:00 – 00:10` | **01. Hook & Title** | Tactical intro presenting RESQ-RT for QNX SDP 8.0 (`SCHED_FIFO`, `LightweightCNN`, FastAPI Gateway). |
| `00:11 – 00:22` | **02. The Problem** | Animated shared FIFO queue contention showing background telemetry (`LOG_DUMP`, `BAT_POLL`, `UI_SYNC`) blocking a critical `VICTIM ALERT!` past its deadline. |
| `00:23 – 00:39` | **03. The Solution** | Animated 3-stage deterministic pipeline: QNX SDP 8.0 `SCHED_FIFO` lanes -> PyTorch `LightweightCNN` (`0.41 ms`) -> Operator Telemetry Bench. |
| `00:40 – 00:54` | **04. Live Vision Inference** | Live dashboard displaying `Actor002_a10_f0001.jpg` classified via `POST /predict` (`ACTOR004`, `74.29%`, `kaggle_resq_rt_best_pt_image`) with live Safety Verdict Plate and Raw Tensor Payload JSON. |
| `00:55 – 01:07` | **05. Priority Queues & RTT** | Live clicking of `Critical`, `High`, and `Normal` presets in the Priority Event Console, updating the Recharts RTT latency bar graph and sequence audit table in real time. |
| `01:08 – 01:19` | **06. Model Diagnostics** | Live view of `/debug/model` and `/model/metrics` showing checkpoint state (`loaded: true`) and honest `qnx_runtime_verified: false` flags. |
| `01:20 – 01:33` | **07. Benchmark Summary** | Closing benchmark cards (`0.4112 ms`, `100% / 1.0`, `10 CLASSES`, `SCHED_FIFO`), live API URL, and GitHub link. |

---

## 2. Full Narration Script (Reference / Captions)

> **00:00** — In aerial search and rescue, milliseconds decide survival. Introducing RESQ-RT: a deterministic edge vision and safety telemetry bench built for QNX SDP 8.0.
>
> **00:11** — On standard operating systems, background logs and battery polling crowd the same queue as urgent vision frames. Critical victim alerts get stuck behind routine traffic, causing unpredictable jitter.
>
> **00:23** — RESQ-RT fixes this with a three-stage deterministic architecture. QNX preemptive priority lanes route critical alerts first, a PyTorch LightweightCNN classifies frames in 0.41 milliseconds, and operators audit every event live.
>
> **00:40** — Here is the live system running end to end. Uploading a real aerial dataset frame dispatches the raw pixels directly to our FastAPI predict endpoint. Instantly, the Safety Verdict Plate, confidence score, and JSON payload update from our trained PyTorch model.
>
> **00:55** — Next, the Priority Event Console lets operators test PRIO_CRITICAL, PRIO_HIGH, and PRIO_NORMAL queues on demand. Every dispatch is plotted on the live latency chart and recorded in the sequence audit table.
>
> **01:08** — Finally, Model Diagnostics exposes live checkpoint state and evaluation metrics straight from the server, while keeping hardware-in-the-loop QNX verification flags completely transparent.
>
> **01:20** — 0.41 millisecond average inference, ten aerial classes, and deterministic QNX architecture. Built for the QNX Global Hackathon. Thank you for watching RESQ-RT.

---

## 3. 2-Minute Live Judge Testing Playbook

Judges can verify the working system directly in a browser:

1. **Confirm Live Checkpoint Health:**
   * Visit `https://syaefur-resq-rt-api.hf.space/debug/model` and verify `"loaded": true` and `"model_arch": "LightweightCNN"`.
2. **Test Live Aerial Image Classification:**
   * Open the **RESQ-RT Telemetry Bench** web UI.
   * Click **Load Frame** and upload any `.jpg` or `.png` image.
   * Confirm **Safety Verdict Plate** updates with `"model_source": "kaggle_resq_rt_best_pt_image"`, live confidence %, measured RTT, and exact JSON payload.
3. **Verify Priority Queue Telemetry:**
   * Click **Critical**, **High**, and **Normal** in **Priority Event Console** (or toggle **Live Stream**) and watch the RTT chart and filterable audit table populate live.
4. **Audit Verification Honesty:**
   * Switch to the **Model Diagnostics** and **QNX 8.0 Spec** tabs to inspect raw server metrics and explicit verification boundaries.
