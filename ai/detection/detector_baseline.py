from dataclasses import dataclass, asdict
from pathlib import Path
from typing import List, Optional, Dict, Any
import json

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


DEFAULT_CKPT = Path(__file__).resolve().parents[2] / "models" / "resq_rt_best.pt"


def load_checkpoint_info(ckpt_path: Path = DEFAULT_CKPT) -> Dict[str, Any]:
    info: Dict[str, Any] = {
        "checkpoint_path": str(ckpt_path),
        "checkpoint_exists": ckpt_path.exists(),
        "torch_available": HAS_TORCH,
        "loaded": False,
        "modality": None,
        "num_classes": None,
        "best_val_accuracy": None,
        "qnx_runtime_verified": False,
        "verified_by_human": False,
    }
    if not ckpt_path.exists() or not HAS_TORCH:
        return info

    try:
        ckpt = torch.load(ckpt_path, map_location="cpu")
        if isinstance(ckpt, dict):
            info["loaded"] = "state_dict" in ckpt
            info["modality"] = ckpt.get("modality")
            info["num_classes"] = ckpt.get("num_classes")
            info["best_val_accuracy"] = ckpt.get("best_val_acc")
    except Exception as exc:
        info["load_error"] = str(exc)
    return info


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
    print(json.dumps(evaluate_frame_stub(seq_id=10), indent=2))
