import sys
import unittest
from pathlib import Path

ROOT = Path("/mnt/d/resq-rt/code")
sys.path.insert(0, str(ROOT / "ai" / "detection"))
sys.path.insert(0, str(ROOT))

from detector_baseline import evaluate_frame_stub
from backend.app.main import health, ingest_event, EventIn


class TestResqRtBaseline(unittest.TestCase):
    def test_evaluate_frame_stub_clamps_confidence(self):
        res = evaluate_frame_stub(seq_id=1, priority="PRIO_HIGH", confidence=1.5)
        self.assertEqual(res["confidence"], 1.0)
        self.assertFalse(res["verified_by_human"])

    def test_backend_handlers(self):
        self.assertEqual(health()["status"], "ok")
        ev_res = ingest_event(EventIn(seq_id=2, priority="PRIO_CRITICAL", confidence=0.9))
        self.assertTrue(ev_res["accepted"])


if __name__ == "__main__":
    unittest.main()
