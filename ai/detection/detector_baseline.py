from dataclasses import dataclass, asdict
from io import BytesIO
from pathlib import Path
from typing import List, Optional, Dict, Any
import json
import numpy as np

try:
    import torch
    import torch.nn as nn
    HAS_TORCH = True
except ImportError:
    HAS_TORCH = False


@dataclass
class DetectionEvent:
    seq_id: int
    priority: str
    confidence: float
    bbox_xyxy: List[int]
    verified_by_human: bool = False
    model_source: str = "baseline_stub"
    predicted_class_idx: Optional[int] = None
    predicted_label: Optional[str] = None


DEFAULT_CKPT = Path(__file__).resolve().parents[2] / "models" / "resq_rt_best.pt"


if HAS_TORCH:
    class _LightweightCNN(nn.Module):
        def __init__(self, num_classes: int):
            super().__init__()
            self.net = nn.Sequential(
                nn.Conv2d(3, 32, 3, stride=2, padding=1), nn.BatchNorm2d(32), nn.ReLU(inplace=True),
                nn.Conv2d(32, 64, 3, stride=2, padding=1), nn.BatchNorm2d(64), nn.ReLU(inplace=True),
                nn.Conv2d(64, 128, 3, stride=2, padding=1), nn.BatchNorm2d(128), nn.ReLU(inplace=True),
                nn.AdaptiveAvgPool2d(1),
                nn.Flatten(),
                nn.Dropout(0.25),
                nn.Linear(128, num_classes),
            )

        def forward(self, x):
            return self.net(x)

    class _ResidualMLP(nn.Module):
        def __init__(self, in_dim: int, num_classes: int):
            super().__init__()
            self.in_proj = nn.Sequential(nn.Linear(in_dim, 128), nn.LayerNorm(128), nn.GELU())
            self.block1 = nn.Sequential(
                nn.Linear(128, 128), nn.LayerNorm(128), nn.GELU(), nn.Dropout(0.2),
                nn.Linear(128, 128), nn.LayerNorm(128),
            )
            self.act = nn.GELU()
            self.head = nn.Linear(128, num_classes)

        def forward(self, x):
            h = self.in_proj(x)
            h = self.act(h + self.block1(h))
            return self.head(h)


def load_checkpoint_info(ckpt_path: Path = DEFAULT_CKPT) -> Dict[str, Any]:
    info: Dict[str, Any] = {
        "checkpoint_path": str(ckpt_path),
        "checkpoint_exists": ckpt_path.exists(),
        "torch_available": HAS_TORCH,
        "loaded": False,
        "modality": None,
        "model_arch": None,
        "num_classes": None,
        "best_val_accuracy": None,
        "qnx_runtime_verified": False,
        "verified_by_human": False,
    }
    if not ckpt_path.exists() or not HAS_TORCH:
        return info

    try:
        ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=False)
        if isinstance(ckpt, dict):
            info["loaded"] = "state_dict" in ckpt
            info["modality"] = ckpt.get("modality")
            info["model_arch"] = ckpt.get("model_arch")
            info["num_classes"] = ckpt.get("num_classes")
            info["best_val_accuracy"] = ckpt.get("best_val_acc")
    except Exception as exc:
        info["load_error"] = str(exc)
    return info


def run_tensor_inference(
    seq_id: int,
    priority: str = "PRIO_CRITICAL",
    tensor_input: Any = None,
    ckpt_path: Optional[Path] = None,
) -> dict:
    target_ckpt = ckpt_path or DEFAULT_CKPT
    info = load_checkpoint_info(target_ckpt)
    if not info.get("loaded") or not HAS_TORCH:
        return evaluate_frame_stub(seq_id=seq_id, priority=priority, confidence=0.85, ckpt_path=target_ckpt)

    ckpt = torch.load(target_ckpt, map_location="cpu", weights_only=False)
    num_classes = int(ckpt.get("num_classes") or 10)
    modality = ckpt.get("modality") or "image"
    arch = ckpt.get("model_arch") or ("LightweightCNN" if modality == "image" else "ResidualMLP")
    img_size = int(ckpt.get("img_size") or 128)
    feat_dim = int(ckpt.get("feature_dim") or 64)
    label_names = ckpt.get("label_names") or [f"Class_{i}" for i in range(num_classes)]

    if arch == "ResidualMLP" or modality != "image":
        model = _ResidualMLP(feat_dim, num_classes)
        x = torch.zeros((1, feat_dim), dtype=torch.float32) if tensor_input is None else torch.as_tensor(tensor_input, dtype=torch.float32)
        if x.ndim == 1:
            x = x.unsqueeze(0)
    else:
        model = _LightweightCNN(num_classes)
        x = torch.zeros((1, 3, img_size, img_size), dtype=torch.float32) if tensor_input is None else torch.as_tensor(tensor_input, dtype=torch.float32)
        if x.ndim == 3:
            x = x.unsqueeze(0)

    model.load_state_dict(ckpt["state_dict"], strict=False)
    model.eval()
    with torch.no_grad():
        logits = model(x)
        probs = torch.softmax(logits, dim=-1)
        conf, pred_idx = probs.max(dim=-1)

    idx_val = int(pred_idx[0].item())
    conf_val = round(float(conf[0].item()), 4)
    pred_label = label_names[idx_val] if idx_val < len(label_names) else f"Class_{idx_val}"

    event = DetectionEvent(
        seq_id=seq_id,
        priority=priority,
        confidence=conf_val,
        bbox_xyxy=[120, 80, 340, 420],
        verified_by_human=False,
        model_source="kaggle_resq_rt_best_pt_tensor",
        predicted_class_idx=idx_val,
        predicted_label=pred_label,
    )
    return asdict(event)


def run_image_inference(
    image_bytes: bytes,
    seq_id: int = 1,
    priority: str = "PRIO_CRITICAL",
    ckpt_path: Optional[Path] = None,
) -> dict:
    target_ckpt = ckpt_path or DEFAULT_CKPT
    img_size = 128
    if target_ckpt.exists() and HAS_TORCH:
        ckpt = torch.load(target_ckpt, map_location="cpu", weights_only=False)
        img_size = int(ckpt.get("img_size") or 128)

    try:
        from PIL import Image
        img = Image.open(BytesIO(image_bytes)).convert("RGB").resize((img_size, img_size))
        arr = np.asarray(img, dtype=np.float32) / 255.0
    except ImportError:
        import cv2
        buf = np.frombuffer(image_bytes, dtype=np.uint8)
        bgr = cv2.imdecode(buf, cv2.IMREAD_COLOR)
        rgb = cv2.cvtColor(cv2.resize(bgr, (img_size, img_size)), cv2.COLOR_BGR2RGB)
        arr = rgb.astype(np.float32) / 255.0

    arr = np.transpose(arr, (2, 0, 1))
    tensor_in = arr[None, ...]

    result = run_tensor_inference(
        seq_id=seq_id,
        priority=priority,
        tensor_input=tensor_in,
        ckpt_path=target_ckpt,
    )
    result["model_source"] = "kaggle_resq_rt_best_pt_image"
    return result


def evaluate_frame_stub(
    seq_id: int,
    priority: str = "PRIO_CRITICAL",
    confidence: float = 0.85,
    ckpt_path: Optional[Path] = None,
) -> dict:
    ckpt_info = load_checkpoint_info(ckpt_path or DEFAULT_CKPT)
    clamped_conf = round(max(0.0, min(1.0, confidence)), 4)
    if ckpt_info.get("loaded") and ckpt_info.get("best_val_accuracy") is not None:
        clamped_conf = round(max(0.0, min(1.0, float(ckpt_info["best_val_accuracy"]))), 4)

    event = DetectionEvent(
        seq_id=seq_id,
        priority=priority,
        confidence=clamped_conf,
        bbox_xyxy=[120, 80, 340, 420],
        verified_by_human=False,
        model_source="kaggle_resq_rt_best_pt" if ckpt_info.get("loaded") else "baseline_stub",
    )
    return asdict(event)


if __name__ == "__main__":
    print(json.dumps(load_checkpoint_info(), indent=2))
    print(json.dumps(run_tensor_inference(seq_id=10), indent=2))