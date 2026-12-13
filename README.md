---
title: Resq Rt Api
emoji: 🚀
colorFrom: blue
colorTo: indigo
sdk: gradio
app_file: app.py
pinned: false
---
# RESQ-RT

**Real-Time Rescue Intelligence**

> Every Second Matters.

An AI-powered real-time search and rescue intelligence
platform targeting QNX 8.0.

Built for the QNX Global Hackathon 2026.

[English](docs/en/README.md) |
[Bahasa Indonesia](docs/id/README.md)

## Development Status

Repository initialization and architecture planning.

The QNX runtime, AI pipeline, dashboard, and benchmarks
are not yet implemented or validated.

## Problem

Search and rescue operations require timely processing of
aerial observations, candidate detections, telemetry,
and system failures.

RESQ-RT investigates how a real-time operating system can
support predictable handling of critical rescue events.

## Planned Architecture

- QNX 8.0 native C/C++ real-time core
- Native QNX interprocess communication
- Priority-aware event processing
- Deadline monitoring and software watchdog
- AI-based aerial person detection on the host
- FastAPI and WebSocket communication
- React mission control dashboard
- Scenario simulation and mission replay
- Reproducible performance benchmarks

## Target Environment

| Component | Target |
|---|---|
| Development host | Windows / Linux |
| Real-time OS | QNX 8.0 |
| Target architecture | x86_64 |
| Virtual target | QEMU |
| AI | Python |
| Native core | C/C++ |
| Backend | FastAPI |
| Frontend | React and TypeScript |
| License | MIT |

## Documentation

- [Architecture](ARCHITECTURE.md)
- [Milestones](MILESTONES.md)
- [Agent Instructions](AGENTS.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)
- [Changelog](CHANGELOG.md)

## Getting Started

Clone the repository:

    git clone https://github.com/MENSTRUE/RESQ-RT.git
    cd RESQ-RT

QNX installation and build instructions will be added
after the environment verification milestone.

## Safety Disclaimer

RESQ-RT is an experimental research and hackathon
prototype. It is not certified for operational rescue,
medical diagnosis, autonomous flight, or safety-critical
deployment.

AI detections require human verification.

## License

MIT. Third-party software, datasets, models, and QNX
components retain their respective licenses.
