from dataclasses import dataclass, asdict
from typing import List
import json


@dataclass
class DetectionEvent:
    seq_id: int
    priority: str
    confidence: float
    bbox_xyxy: List[int]
    verified_by_human: bool = False


def evaluate_frame_stub(seq_id: int, priority: str = "PRIO_CRITICAL", confidence: float = 0.85) -> dict:
    event = DetectionEvent(
        seq_id=seq_id,
        priority=priority,
        confidence=round(max(0.0, min(1.0, confidence)), 4),
        bbox_xyxy=[120, 80, 340, 420],
        verified_by_human=False,
    )
    return asdict(event)


if __name__ == "__main__":
    sample = evaluate_frame_stub(seq_id=10, priority="PRIO_CRITICAL", confidence=0.91)
    print(json.dumps(sample, indent=2))
