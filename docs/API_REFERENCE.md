# RESQ-RT REST API & QNX Bridge Reference

* **Hosted Gateway Base URL:** `https://syaefur-resq-rt-api.hf.space`
* **Interactive Swagger / OpenAPI:** `https://syaefur-resq-rt-api.hf.space/docs`
* **QNX QEMU Host Bridge TCP Port:** `8081` (`qnx_edge/qnx_bridge.py`)

---

## REST Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Gateway liveness check (`{"status": "ok"}`) |
| `GET` | `/model/metrics` | Verified Kaggle training & inference benchmark metrics |
| `GET` | `/debug/model` | Live PyTorch runtime & `resq_rt_best.pt` checkpoint state |
| `POST` | `/predict` | Real PyTorch `LightweightCNN` inference on base64 RGB image |
| `POST` | `/events` | Priority event dispatch (`PRIO_CRITICAL` / `PRIO_HIGH` / `PRIO_NORMAL`) |

---

## `POST /predict` Example
```json
{
  "image_base64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ...",
  "seq_id": 101,
  "priority": "PRIO_CRITICAL",
  "filename": "Actor002_a10_f0001.jpg"
}
```

**Response (`200 OK`):**
```json
{
  "accepted": true,
  "filename": "Actor002_a10_f0001.jpg",
  "event": { "seq_id": 101, "priority": "PRIO_CRITICAL", "confidence": 0.7429 },
  "inference": {
    "seq_id": 101,
    "priority": "PRIO_CRITICAL",
    "confidence": 0.7429,
    "bbox_xyxy": [120, 80, 340, 420],
    "verified_by_human": false,
    "model_source": "kaggle_resq_rt_best_pt_image",
    "predicted_class_idx": 3,
    "predicted_label": "ACTOR004"
  }
}
```

---

## QNX Edge JSON Packet Format (`resq_rt_qnx` -> `qnx_bridge.py`)
```json
{
  "seq_id": 100,
  "priority": "PRIO_CRITICAL",
  "confidence": 0.9941,
  "qnx_sched_prio": 60,
  "qnx_ipc_latency_us": 14.82,
  "qnx_runtime_verified": true
}
```
