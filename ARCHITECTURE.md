# RESQ-RT System Architecture

Status: Proposed architecture, not yet implemented.

## System Flow

    Aerial Video / Telemetry
              |
              v
       Host AI Inference
              |
              v
       Host-QNX Gateway
              |
              v
       QNX 8.0 RT Core
              |
              v
      Backend Event Stream
              |
              v
      Mission Control UI

## Components

### QNX Real-Time Core

Planned native C/C++ services:

- Message passing and IPC
- Bounded event queues
- Priority-aware processing
- Monotonic timing measurements
- Deadline monitoring
- Software watchdog
- Fault handling and recovery reporting

### AI Engine

- Aerial person detection
- Confidence scores
- Candidate event generation
- Human verification workflow

Inference initially runs on the host computer.

### Backend

- REST API
- WebSocket event stream
- QNX communication gateway
- Mission state management
- Event logging

### Frontend

- Mission overview
- Live mission
- Detection queue
- Fleet and sensors
- RTOS diagnostics
- Scenario laboratory
- Mission replay
- Reports
- Settings

### Simulation

- Telemetry replay
- Synthetic system faults
- Communication loss
- CPU stress
- Event bursts

## Proposed Evaluation

Measure:

- IPC round-trip latency
- Event processing latency
- Scheduling jitter
- Deadline miss rate
- Queue saturation behavior
- Watchdog detection time
- Recovery behavior
- AI precision and recall

All measurements must identify the target, configuration,
workload and sample count.

QEMU results must not be presented as hard real-time
guarantees for physical hardware.