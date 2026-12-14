# Codelab: Building a Deterministic Edge Vision & Safety Telemetry Dispatcher on QNX SDP 8.0 (QEMU) + PyTorch

> **Target Track & Bonus Prize:** QNX Global Hackathon — *Best Codelab / Tutorial* & *Best Use of QNX-Specific Technologies*  
> **Estimated Time:** 30 minutes  
> **Target Environment:** QNX SDP 8.0 (`QNX Everywhere`), QEMU `x86_64` (or Raspberry Pi 4 `aarch64le`), Python 3.11+, PyTorch, FastAPI, React

---

## Learning Objectives
By the end of this codelab, you will:
1. Build a native **QNX SDP 8.0** multi-threaded C dispatcher using **`ChannelCreate`**, **`ConnectAttach`**, **`MsgSend`**, **`MsgReceive`**, and **`MsgReply`**.
2. Enforce preemptive mixed-criticality priority isolation using **`SCHED_FIFO`** (`PRIO_CRITICAL=60`, `PRIO_HIGH=40`) vs **`SCHED_RR`** (`PRIO_NORMAL=20`).
3. Measure microsecond-level IPC dispatch latency using hardware **`ClockCycles()`** and `SYSPAGE_ENTRY(qtime)->cycles_per_sec`.
4. Cross-compile with **`qcc`**, run inside **QNX 8.0 QEMU x86_64** (no physical hardware required), and relay live deterministic telemetry to a PyTorch `LightweightCNN` inference gateway and React operator bench.

---

## Prerequisites
* Free non-commercial **QNX SDP 8.0** license via [QNX Everywhere](https://www.qnx.com/products/everywhere/)
* **QEMU** (`qemu-system-x86_64`) and the official QNX 8.0 QEMU image (or QNX Software Center Quick Start Target Image)
* **Git** & **Python 3.10+** on your host machine

---

## Step 1: Clone the RESQ-RT Repository
```bash
git clone https://github.com/MENSTRUE/RESQ-RT.git
cd RESQ-RT
```

Inspect the native QNX module under `qnx_edge/`:
* `qnx_edge/src/resq_rt_qnx.c` — Native QNX Neutrino IPC + `SCHED_FIFO` dispatcher
* `qnx_edge/Makefile` — `qcc` cross-compilation rules for `x86_64` and `aarch64le`
* `qnx_edge/qnx_bridge.py` — Host TCP-to-HTTPS bridge connecting QEMU to FastAPI
* `qnx_edge/run_in_qnx.sh` — Verification runner script for inside QNX 8.0

---

## Step 2: Understand the QNX-Specific Microkernel Pattern

Unlike general-purpose Linux pipes or shared queues, QNX Neutrino provides **synchronous message passing with built-in priority inheritance**:

1. **Create a kernel IPC channel (`ChannelCreate`):**
   The high-priority dispatcher thread opens a channel and blocks in `MsgReceive()` with zero busy-wait CPU overhead.
2. **Attach prioritized producer threads (`ConnectAttach` + `SCHED_FIFO`):**
   Three sensor producers (`PRIO_NORMAL` at 20, `PRIO_HIGH` at 40, `PRIO_CRITICAL` at 60) attach to the channel and call `MsgSend()`.
3. **Measure exact hardware cycles (`ClockCycles`):**
   Before `MsgSend()`, each producer timestamps `msg.send_cycles = ClockCycles()`. Immediately upon `MsgReceive()`, the dispatcher reads `ClockCycles()` again and converts the delta using `SYSPAGE_ENTRY(qtime)->cycles_per_sec`:
   ```c
   double lat_us = ((double)(now_cycles - msg.send_cycles) * 1000000.0)
                   / (double)SYSPAGE_ENTRY(qtime)->cycles_per_sec;
   ```
4. **Immediate reply (`MsgReply`):**
   The dispatcher replies before logging or network I/O so the real-time producer thread is unblocked in microseconds.

---

## Step 3: Cross-Compile for QNX SDP 8.0 (`qcc`)

Source your QNX SDP 8.0 environment script (WSL/Linux or QNX Momentics shell):

```bash
source ~/qnx800/qnxsdp-env.sh
cd qnx_edge

# Verify QNX toolchain environment
make info

# Build for QNX 8.0 QEMU x86_64 (default)
make TARGET=x86_64

# Or build for Raspberry Pi 4 (ARM64)
make TARGET=aarch64le
```

**Verification:** Confirm the compiled ELF binary exists at `qnx_edge/build/x86_64/resq_rt_qnx`:
```bash
file build/x86_64/resq_rt_qnx
# Expected: ELF 64-bit LSB executable, x86-64, ... QNX
```

---

## Step 4: Start the Host Telemetry Bridge (Optional Live Cloud Sync)

On your host machine (Windows PowerShell or Linux terminal), launch the TCP-to-HTTPS bridge so packets emitted by QNX inside QEMU automatically forward to the live Hugging Face PyTorch gateway (`https://syaefur-resq-rt-api.hf.space/events`):

```bash
python qnx_edge/qnx_bridge.py --port 8081
```

Leave this terminal running while you boot QNX QEMU.

---

## Step 5: Deploy & Execute Inside QNX SDP 8.0 (QEMU x86_64)

1. Boot your QNX 8.0 QEMU image with user-mode networking (forwarding SSH port `2222` to guest `22`):
   ```bash
   qemu-system-x86_64 -smp 2 -m 1024      -drive file=qnx8_x86_64.qcow2,if=virtio      -net nic,model=virtio -net user,hostfwd=tcp::2222-:22      -nographic
   ```
2. Copy the compiled binary and runner script into QNX QEMU via `scp`:
   ```bash
   scp -P 2222 qnx_edge/build/x86_64/resq_rt_qnx qnx_edge/run_in_qnx.sh qnxuser@127.0.0.1:/tmp/
   ```
3. SSH into QNX 8.0 and run the deterministic benchmark:
   ```bash
   ssh -p 2222 qnxuser@127.0.0.1
   cd /tmp && chmod +x resq_rt_qnx run_in_qnx.sh
   # Run standalone (offline):
   ./run_in_qnx.sh
   # OR relay live events to host bridge (QEMU host gateway IP is 10.0.2.2):
   ./run_in_qnx.sh 10.0.2.2 8081
   ```

**Expected Output Inside QNX 8.0:**
* `uname -a` confirms `QNX ... 8.0.0 ... x86pc`
* `pidin info` reports active QNX Neutrino microkernel processors and memory
* `[QNX-DISPATCH]` prints live JSON telemetry lines with microsecond `qnx_ipc_latency_us`
* Summary block compares average and max latency across `PRIO_CRITICAL (FIFO 60)`, `PRIO_HIGH (FIFO 40)`, and `PRIO_NORMAL (RR 20)`

---

## Step 6: Verify End-to-End Vision Inference on the Telemetry Bench

1. Open the **RESQ-RT Telemetry Bench** web UI (or Swagger at `https://syaefur-resq-rt-api.hf.space/docs`).
2. Click **Load Frame** and upload an aerial frame (`Actor001`–`Actor010` JPG/PNG).
3. Observe the live PyTorch `LightweightCNN` classification (`resq_rt_best.pt`, `0.4112 ms/sample` training benchmark), confidence score, gateway RTT chart, and raw JSON payload inspector.

---

## Troubleshooting

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| `qcc: command not found` | QNX environment variables not sourced | Run `source ~/qnx800/qnxsdp-env.sh` before `make` |
| `Failed to spawn dispatcher thread` | Non-root user lacks `PROCMGR_AID_PRIORITY` | Run binary as `root` inside QNX QEMU or lower max priority below user limit |
| Bridge receives no packets from QEMU | Windows Firewall blocking TCP `8081` or wrong host IP | Verify QEMU user-mode host IP (`10.0.2.2`) and allow Python on local port `8081` |
