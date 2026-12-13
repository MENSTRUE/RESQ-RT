# RESQ-RT Development Milestones

Hackathon: QNX Global Hackathon 2026
Category: Robotics & Medical
Deadline: 2026-12-16 02:00 WIB
Budget target: IDR 0

## Progress Rules

- Preserve historical milestone records.
- Append real evidence after completing each milestone.
- Do not mark a milestone complete without verification.
- Record failed tests and unresolved blockers.

## M01 - Repository Initialization
Target: December 5

- [x] Project architecture defined
- [x] Repository scaffold prepared
- [ ] Local initialization verified
- [ ] Initial GitHub push verified

## M02 - QNX Environment
Target: December 5

- [ ] QNX Everywhere registration
- [ ] Non-commercial license activation
- [x] QNX Software Center installation
- [x] QNX SDP 8.0 installation
- [ ] Virtual target setup
- [ ] QNX boot verification
- [x] Native Hello World compilation
- [ ] Native executable running on QNX

## M03 - Native Real-Time Core
Target: December 6-7

- [ ] Native IPC
- [ ] Event message schema
- [ ] Priority-aware processing
- [ ] Bounded queue
- [ ] Deadline monitoring
- [ ] Watchdog
- [ ] Fault reporting
- [ ] Native integration tests

## M04 - AI Pipeline
Target: December 8

- [ ] Dataset discovery
- [ ] Dataset license audit
- [ ] Data provenance
- [ ] Person detection baseline
- [ ] Evaluation protocol
- [ ] Model evaluation
- [ ] Inference event integration

## M05 - Backend Integration
Target: December 9

- [ ] FastAPI
- [ ] Host-to-QNX gateway
- [ ] WebSocket
- [ ] Mission state
- [ ] Event persistence
- [ ] API integration tests

## M06 - Mission Control Dashboard
Target: December 10-11

- [ ] UI design system
- [ ] Mission overview
- [ ] Live mission
- [ ] Detection queue
- [ ] Fleet and sensors
- [ ] RTOS diagnostics
- [ ] Scenario laboratory
- [ ] Mission replay
- [ ] Reports
- [ ] Settings
- [ ] English and Indonesian localization

## M07 - Benchmark and Validation
Target: December 12

- [ ] End-to-end integration
- [ ] Latency benchmark
- [ ] Jitter benchmark
- [ ] Deadline miss measurements
- [ ] Stress scenarios
- [ ] Watchdog verification
- [ ] Recovery verification
- [ ] Raw benchmark evidence

## M08 - Documentation and Codelab
Target: December 13

- [ ] Reproducible installation guide
- [ ] QNX build and run guide
- [ ] Architecture documentation
- [ ] Dataset documentation
- [ ] Model card
- [ ] Benchmark report
- [ ] Bilingual documentation
- [ ] Public codelab

## M09 - Final Release
Target: December 14

- [ ] Final repository audit
- [ ] Public license verification
- [ ] Clean installation test
- [ ] Release preparation
- [ ] Demonstration video under 3 minutes
- [ ] Public YouTube video
- [ ] Devpost project submission

## M10 - Emergency Buffer
Target: December 15

- [ ] Review submitted project
- [ ] Resolve remaining critical issues
- [ ] Verify all submission links

## Evidence Log

Append dated verification results here.

No runtime or performance evidence exists at initialization.
### 2026-12-12 08:01 WIB - M02 Build & Toolchain Check (Partial / Blocked on IFS & Runtime)
- Verified: QNX Software Center installed in environment; `ntox86_64-gcc` (12.2.0) and binutils for `x86_64` compiled `/mnt/d/resq-rt/code/qnx/build/resq_rt_core` (`ELF 64-bit LSB pie executable, x86-64`, interpreter `/usr/lib/ldqnx-64.so.2`).
- Blocked / Not Verified: `make` in `~/qnx_bsp` failed because `mk/qconfig.mk` is missing (`qconfig.mk` incomplete); `mkifs` failed with `Failed to open licensing library: /home/sena/qnx800/host/linux/x86_64/usr/lib/liblicense.so.1` (`license check failed`), so no `.ifs` image was built and QEMU QNX runtime execution has not occurred.
- Repo state: `qnx/include/rt_event.h` and `qnx/src/rt_core.c` added; `ai`, `backend`, `scripts`, and `simulation` still contain only `.gitkeep` scaffold files.
## Kaggle Baseline & Tensor Inference Integration
- Trained `LightweightCNN` on NOMAD `Actor001`-`Actor010` (4,575 images) on Kaggle GPU.
- Integrated `models/resq_rt_best.pt` metadata, tensor inference path, and `reports/experiments/metrics.json`.
- `qnx_runtime_verified` remains `false`; `verified_by_human` remains `false`.
