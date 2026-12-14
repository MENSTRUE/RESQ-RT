#!/bin/sh
# Run inside QNX SDP 8.0 target (QEMU x86_64 or Raspberry Pi 4)
# Usage:
#   ./run_in_qnx.sh                # Standalone local verification
#   ./run_in_qnx.sh 10.0.2.2 8081  # Forward live QNX events to host bridge

BRIDGE_HOST="$1"
BRIDGE_PORT="${2:-8081}"

echo "============================================="
echo "RESQ-RT // QNX SDP 8.0 TARGET VERIFICATION"
echo "============================================="
uname -a
echo "--- Active QNX Kernel Info ---"
pidin info | head -n 6
echo "---------------------------------------------"

if [ -n "$BRIDGE_HOST" ]; then
    ./resq_rt_qnx --bridge-host "$BRIDGE_HOST" --bridge-port "$BRIDGE_PORT" --count 5
else
    ./resq_rt_qnx --count 5
fi
