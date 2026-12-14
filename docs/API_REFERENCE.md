# RESQ-RT REST API Reference

* **Hosted Base URL:** `https://syaefur-resq-rt-api.hf.space`
* **Interactive Swagger / OpenAPI UI:** `https://syaefur-resq-rt-api.hf.space/docs`
* **Content Type:** `application/json`

---

## Endpoint Summary

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Gateway liveness check |
| `GET` | `/model/metrics` | Verified Kaggle training & evaluation benchmark metrics |
| `GET` | `/debug/model` | Live PyTorch runtime & `resq_rt_best.pt` checkpoint status |
| `POST` | `/predict` | Real PyTorch `LightweightCNN` inference on base64 RGB image |
| `POST` | `/events` | Priority tier event dispatch (`PRIO_CRITICAL` / `HIGH` / `NORMAL`) |

---

## 1. `GET /health`
Returns server liveness status.

```bash
curl -s https://syaefur-resq-rt-api.hf.space/health
```

**Response (`200 OK`):**
```json
{
  "status": "ok"
}
```

---

## 2. `GET /model/metrics`
Returns training metadata and evaluation metrics for `resq_rt_best.pt`.

```bash
curl -s https://syaefur-resq-rt-api.hf.space/model/metrics
```

**Response (`200 OK`):**
```json
{
  "environment": "kaggle_notebook",
  "device": "cuda",
  "dataset": "/kaggle/input/datasets/iabhishekoza/resq-a-novel-aerial-actor001/Actor001-Actor010",
  "model_arch": "LightweightCNN",
  "num_classes": 10,
  "train_samples": 1658,
  "val_samples": 353,
  "best_epoch": 10,
  "best_val_acc": 1.0,
  "best_val_loss": 0.2996,
  "macro_f1": 1.0,
  "test_accuracy": 1.0,
  "avg_inference_ms_per_sample": 0.4112,
  "model_weight_file": "resq_rt_best.pt",
  "onnx_exported": false,
  "qnx_runtime_verified": false,
  "verified_by_human": false
}
```

---

## 3. `GET /debug/model`
Returns real-time PyTorch checkpoint verification state inside the container.

```bash
curl -s https://syaefur-resq-rt-api.hf.space/debug/model
```

**Response (`200 OK`):**
```json
{
  "checkpoint_path": "/app/models/resq_rt_best.pt",
  "checkpoint_exists": true,
  "torch_available": true,
  "loaded": true,
  "modality": "image",
  "model_arch": "LightweightCNN",
  "num_classes": 10,
  "best_val_accuracy": 1.0,
  "qnx_runtime_verified": false,
  "verified_by_human": false
}
```

---

## 4. `POST /predict`
Decodes a base64-encoded image frame (with or without `data:image/...;base64,` prefix), resizes it to `128x128` RGB, and executes a real forward pass through `resq_rt_best.pt`.

**Request Schema (`PredictRequest`):**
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
  "event": {
    "seq_id": 101,
    "priority": "PRIO_CRITICAL",
    "confidence": 0.7429
  },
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

**Error Codes:**
* `400 Bad Request` — Invalid base64 image payload (`Invalid base64 image: ...`).

---

## 5. `POST /events`
Dispatches a priority telemetry event (`PRIO_CRITICAL`, `PRIO_HIGH`, or `PRIO_NORMAL`) for latency benchmarking and priority queue audit logging.

**PowerShell Quick Test:**
```powershell
$body = @{ seq_id = 10; priority = "PRIO_CRITICAL"; confidence = 0.9941 } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "https://syaefur-resq-rt-api.hf.space/events" -ContentType "application/json" -Body $body
```

**Response (`200 OK`):**
```json
{
  "accepted": true,
  "event": {
    "seq_id": 10,
    "priority": "PRIO_CRITICAL",
    "confidence": 0.9941
  },
  "inference": {
    "seq_id": 10,
    "priority": "PRIO_CRITICAL",
    "confidence": 0.9941,
    "bbox_xyxy": [120, 80, 340, 420],
    "verified_by_human": false,
    "model_source": "kaggle_resq_rt_best_pt_tensor",
    "predicted_class_idx": 0,
    "predicted_label": "ACTOR001"
  },
  "qnx_runtime_verified": false,
  "verified_by_human": false
}
```
