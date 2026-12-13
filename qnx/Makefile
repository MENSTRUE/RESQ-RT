# RESQ-RT QNX SDP 8.0 Buildfile
# Usage:
#   make qnx-x86_64    -> Build for QNX 8.0 QEMU x86_64 target (requires QNX SDP 8.0 env)
#   make qnx-aarch64   -> Build for QNX 8.0 Raspberry Pi 5 / aarch64le target
#   make host          -> Build POSIX simulation binary on host OS

CFLAGS   = -O2 -Wall -Wextra -Iinclude -Iipc -Iwatchdog
SRCS     = src/main.c ipc/rt_queue.c watchdog/rt_watchdog.c
OUT_DIR  = build

.PHONY: all qnx-x86_64 qnx-aarch64 host clean

all: qnx-x86_64

qnx-x86_64:
    @mkdir -p $(OUT_DIR)
    qcc -Vgcc_ntox86_64 $(CFLAGS) $(SRCS) -o $(OUT_DIR)/resq_rt_qnx_x86_64

qnx-aarch64:
    @mkdir -p $(OUT_DIR)
    qcc -Vgcc_ntoaarch64le $(CFLAGS) $(SRCS) -o $(OUT_DIR)/resq_rt_qnx_aarch64

host:
    @mkdir -p $(OUT_DIR)
    gcc $(CFLAGS) $(SRCS) -o $(OUT_DIR)/resq_rt_host

clean:
    rm -f $(OUT_DIR)/resq_rt_qnx_x86_64 $(OUT_DIR)/resq_rt_qnx_aarch64 $(OUT_DIR)/resq_rt_host
