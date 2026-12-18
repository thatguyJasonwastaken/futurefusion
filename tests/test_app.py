import unittest

from app import BODY_PARTS, simulate_classification


class SimulateClassificationTests(unittest.TestCase):
    def test_same_image_bytes_produce_same_demo_result(self):
        image = b"example image bytes"

        self.assertEqual(simulate_classification(image), simulate_classification(image))

    def test_result_is_labeled_as_a_demo_and_uses_supported_values(self):
        result = simulate_classification(b"another image")

        self.assertIn(result["label"], BODY_PARTS)
        self.assertGreaterEqual(result["confidence"], 60)
        self.assertLessEqual(result["confidence"], 94)
        self.assertTrue(result["is_demo"])

    def test_empty_image_is_rejected(self):
        with self.assertRaises(ValueError):
            simulate_classification(b"")


if __name__ == "__main__":
    unittest.main()
