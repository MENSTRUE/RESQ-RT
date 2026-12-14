# QNX SDP 8.0 Hardware-in-the-Loop (HIL) Deployment Roadmap

This document specifies the engineering path from the current cloud-verified RESQ-RT prototype (`qnx_runtime_verified: false`) to certified on-board execution on **QNX SDP 8.0** target hardware (`qnx_runtime_verified: true`).

---

## 1. Native QNX Priority Dispatcher Blueprint (C / POSIX)

On QNX Neutrino RTOS (SDP 8.0), sensor ingestion and telemetry routing run as isolated threads pinned to strict `SCHED_FIFO` priorities communicating via native QNX IPC (`MsgSend` / `MsgReceive` / `MsgReply`):

```c
#include <pthread.h>
#include <sched.h>
#include <stdio.h>

typedef enum {
    PRIO_NORMAL   = 20,  // Routine battery & heartbeat polling (SCHED_RR)
    PRIO_HIGH     = 40,  // Active target tracking updates (SCHED_FIFO)
    PRIO_CRITICAL = 60   // Victim detection / hazard alerts (SCHED_FIFO)
} resq_prio_t;

int spawn_rt_worker(pthread_t *tid, void *(*fn)(void *), void *arg, int policy, resq_prio_t prio) {
    pthread_attr_t attr;
    struct sched_param param;

    pthread_attr_init(&attr);
    pthread_attr_setinheritsched(&attr, PTHREAD_EXPLICIT_SCHED);
    pthread_attr_setschedpolicy(&attr, policy);
    param.sched_priority = (int)prio;
    pthread_attr_setschedparam(&attr, &param);

    int rc = pthread_create(tid, &attr, fn, arg);
    pthread_attr_destroy(&attr);
    return rc;
}
```

---

## 2. Build & Target Verification Steps (QNX Momentics / `qcc`)

1. **Cross-Compilation:**
   ```bash
   source ~/qnx800/qnxsdp-env.sh
   qcc -Vgcc_ntoaarch64le -O2 -Wall -o resq_rt_dispatcher src/qnx_dispatcher.c -lpthread
   ```
2. **ONNX Export for Zero-Python Edge Inference:**
   * Export `models/resq_rt_best.pt` to `resq_rt_best.onnx` (`opset_version=17`) and apply post-training INT8 quantization for deterministic ARMv8 NEON execution.
3. **Kernel Trace Verification (`tracelogger`):**
   * Capture QNX System Profiler (`tracelogger`) traces under synthetic `PRIO_NORMAL` load saturation to prove zero priority inversion and bounded worst-case execution time (WCET) for `PRIO_CRITICAL` alerts.
4. **Promote Verification Flag:**
   * Once hardware trace logs are archived in `docs/qnx_traces/`, update `/model/metrics` and `/debug/model` to emit `"qnx_runtime_verified": true` linked to the verified build SHA.
