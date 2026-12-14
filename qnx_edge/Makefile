# RESQ-RT Native QNX SDP 8.0 Build File
# Usage:
#   source ~/qnx800/qnxsdp-env.sh
#   make                  # Builds x86_64 binary for QNX 8.0 QEMU
#   make TARGET=aarch64le # Builds ARM64 binary for Raspberry Pi 4

TARGET ?= x86_64
CC     := qcc
CFLAGS := -Vgcc_nto$(TARGET) -O2 -Wall -Wextra -std=gnu11
LIBS   := -lsocket

BUILD_DIR := build/$(TARGET)
BIN       := $(BUILD_DIR)/resq_rt_qnx
SRC       := src/resq_rt_qnx.c

.PHONY: all clean info

all: $(BIN)

$(BUILD_DIR):
	mkdir -p $(BUILD_DIR)

$(BIN): $(SRC) | $(BUILD_DIR)
	$(CC) $(CFLAGS) -o $@ $< $(LIBS)
	@echo "[OK] Built QNX SDP 8.0 binary: $@"

info:
	@echo "QNX_HOST   = $(QNX_HOST)"
	@echo "QNX_TARGET = $(QNX_TARGET)"
	@echo "TARGET     = $(TARGET)"
	@which $(CC)

clean:
	rm -rf build
