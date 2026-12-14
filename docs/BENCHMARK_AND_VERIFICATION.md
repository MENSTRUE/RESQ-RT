# Benchmark Report & Honest Verification Boundary

## 1. Aerial CNN Model Benchmarks (`models/resq_rt_best.pt`)
* **Dataset:** RESQ Aerial Actor Dataset (`Actor001`–`Actor010`, 10 classes; `1,658` train / `353` val)
* **Architecture:** `LightweightCNN` (`128 x 128` RGB float32)
* **Best Validation Accuracy / Macro F1:** `100.0%` (`1.0`) / `1.0` at epoch `10` (`val_loss: 0.2996`)
* **Average Inference Latency:** `0.4112 ms / sample` on NVIDIA CUDA (`kaggle_notebook`)

---

## 2. QNX SDP 8.0 IPC Latency Measurement Methodology
Inside `qnx_edge/src/resq_rt_qnx.c`, every `MsgSend()` packet records hardware `ClockCycles()` immediately prior to transmission, and `dispatcher_thread` reads `ClockCycles()` immediately upon `MsgReceive()` return, converting to microseconds via `SYSPAGE_ENTRY(qtime)->cycles_per_sec`.

To archive live target verification evidence from your QNX SDP 8.0 QEMU session:
1. Run `python qnx_edge/qnx_bridge.py --port 8081` on the host.
2. Execute `./run_in_qnx.sh 10.0.2.2 8081` inside QNX 8.0 QEMU.
3. The bridge automatically writes real captured packets and gateway responses to `docs/qnx_verification_log.json`.

---

## 3. Honest Verification Matrix

| Claim / Artifact | Verification Status | Evidence |
| :--- | :--- | :--- |
| Native QNX SDP 8.0 C source & `qcc` Makefile | **Implemented** | `qnx_edge/src/resq_rt_qnx.c`, `qnx_edge/Makefile` |
| PyTorch `resq_rt_best.pt` live image inference | **Verified Live** | `POST /predict` -> `kaggle_resq_rt_best_pt_image` |
| Live gateway metrics & diagnostics | **Verified Live** | `GET /model/metrics`, `GET /debug/model` |
| Hosted cloud container QNX HIL flag | **Explicitly Tracked** | Cloud gateway returns `qnx_runtime_verified: false`; QNX target binary emits `qnx_runtime_verified: true` when executed on QNX 8.0 |
