import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "ai" / "detection"))
sys.path.insert(0, str(ROOT))

from detector_baseline import evaluate_frame_stub, load_checkpoint_info, run_tensor_inference
from backend.app.main import health, model_metrics, ingest_event, EventIn


class TestResqRtBaseline(unittest.TestCase):
    def test_evaluate_frame_stub_clamps_confidence(self):
        res = evaluate_frame_stub(seq_id=1, priority="PRIO_HIGH", confidence=1.5)
        self.assertLessEqual(res["confidence"], 1.0)
        self.assertGreaterEqual(res["confidence"], 0.0)
        self.assertFalse(res["verified_by_human"])

    def test_checkpoint_and_metrics_integration(self):
        info = load_checkpoint_info()
        self.assertTrue(info["checkpoint_exists"])
        self.assertFalse(info["qnx_runtime_verified"])
        self.assertFalse(info["verified_by_human"])

        metrics = model_metrics()
        self.assertTrue(metrics["available"])
        self.assertFalse(metrics["qnx_runtime_verified"])

    def test_tensor_inference_output(self):
        out = run_tensor_inference(seq_id=7, priority="PRIO_CRITICAL")
        self.assertIn("confidence", out)
        self.assertLessEqual(out["confidence"], 1.0)
        self.assertGreaterEqual(out["confidence"], 0.0)
        self.assertFalse(out["verified_by_human"])

    def test_backend_handlers(self):
        self.assertEqual(health()["status"], "ok")
        ev_res = ingest_event(EventIn(seq_id=2, priority="PRIO_CRITICAL", confidence=0.9))
        self.assertTrue(ev_res["accepted"])
        self.assertIn("inference", ev_res)
        self.assertEqual(ev_res["inference"]["seq_id"], 2)
        self.assertFalse(ev_res["verified_by_human"])
        self.assertFalse(ev_res["qnx_runtime_verified"])


if __name__ == "__main__":
    unittest.main()
