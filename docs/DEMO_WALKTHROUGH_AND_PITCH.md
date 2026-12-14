# Demo Walkthrough, Judge Playbook & Final Submission Checklist

## 1. Pitch Video Breakdown (`demo_resq_rt_final.mp4` — `01:33`)

| Timestamp | Chapter | Content |
| :--- | :--- | :--- |
| `00:00 – 00:10` | **01. Hook & Title** | RESQ-RT introduction for QNX SDP 8.0 (`SCHED_FIFO`, `LightweightCNN`, FastAPI) |
| `00:11 – 00:22` | **02. The Problem** | Shared FIFO queue contention & priority inversion on general-purpose OSes |
| `00:23 – 00:39` | **03. The Solution** | 3-stage deterministic architecture (`PRIO_CRITICAL > PRIO_HIGH > PRIO_NORMAL`) |
| `00:40 – 00:54` | **04. Live Vision Inference** | Real aerial frame (`Actor002_a10_f0001.jpg`) classified live via `POST /predict` |
| `00:55 – 01:07` | **05. Priority Queues & RTT** | Live dispatch of Critical/High/Normal presets + RTT bar chart & audit log |
| `01:08 – 01:19` | **06. Model Diagnostics** | Live `/debug/model` & `/model/metrics` with honest verification boundaries |
| `01:20 – 01:33` | **07. Benchmark Summary** | `0.4112 ms`, `100% / 1.0`, `10 CLASSES`, `SCHED_FIFO`, live links |

*(Optional 25-second QNX QEMU Addendum — still well under the 3-minute Devpost limit: record `./run_in_qnx.sh 10.0.2.2 8081` running inside QNX 8.0 QEMU showing `uname -a`, microsecond `ClockCycles()` IPC output, and live relay in `qnx_bridge.py`.)*

---

## 2. Pre-Submission Compliance Checklist (QNX Global Hackathon)
- [ ] GitHub repository `https://github.com/MENSTRUE/RESQ-RT` is **Public**
- [ ] MIT `LICENSE` file is at repo root and recognized in GitHub's **About** sidebar
- [ ] Native QNX SDP 8.0 source (`qnx_edge/src/resq_rt_qnx.c`) and `qnx_edge/Makefile` are pushed
- [ ] Codelab (`docs/CODELAB_QNX8_EDGE_VISION.md`) URL is added to the **Best Codelab / Tutorial** bonus field on Devpost
- [ ] Demo video is uploaded to YouTube as **Public** (NOT Private/Unlisted) and is under 3 minutes
- [ ] Live API (`https://syaefur-resq-rt-api.hf.space/docs`) and Vercel frontend load cleanly in an incognito window
