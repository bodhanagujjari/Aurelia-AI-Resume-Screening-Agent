import unittest
from types import SimpleNamespace
from unittest.mock import patch

from src.resume_agent.schemas import JobDescriptionAnalysis
from src.resume_agent.analysis import jd_analysis_service as service


class TestJDAnalysisService(unittest.TestCase):

    def setUp(self):
        self.offline_analysis = JobDescriptionAnalysis(
            job_title="Python Developer"
        )
        self.gemini_analysis = JobDescriptionAnalysis(
            job_title="AI Python Developer"
        )

    @patch.object(service, "analyze_job_description_with_gemini")
    @patch.object(service, "analyze_job_description")
    def test_gemini_success(self, offline_mock, gemini_mock):
        gemini_result = SimpleNamespace(analysis=self.gemini_analysis)
        gemini_mock.return_value = gemini_result

        result = service.analyze_job_description_with_fallback(
            "Python Developer JD", "Gemini AI"
        )

        self.assertIs(result.analysis, self.gemini_analysis)
        self.assertIs(result.gemini_result, gemini_result)
        self.assertEqual(result.method, "Gemini AI")
        self.assertEqual(result.warning, "")
        offline_mock.assert_not_called()

    @patch.object(service, "analyze_job_description_with_gemini")
    @patch.object(service, "analyze_job_description")
    def test_gemini_failure_uses_offline_fallback(
        self, offline_mock, gemini_mock
    ):
        gemini_mock.side_effect = RuntimeError("Gemini unavailable")
        offline_mock.return_value = self.offline_analysis

        result = service.analyze_job_description_with_fallback(
            "Python Developer JD", "Gemini AI"
        )

        self.assertIs(result.analysis, self.offline_analysis)
        self.assertIsNone(result.gemini_result)
        self.assertIn("automatic Gemini fallback", result.method)
        self.assertIn("Gemini unavailable", result.warning)
        offline_mock.assert_called_once()

    @patch.object(service, "analyze_job_description_with_gemini")
    @patch.object(service, "analyze_job_description")
    def test_both_analyzers_fail(
        self, offline_mock, gemini_mock
    ):
        gemini_mock.side_effect = RuntimeError("Gemini unavailable")
        offline_mock.side_effect = RuntimeError("Offline analyzer failed")

        with self.assertRaisesRegex(
            RuntimeError, "Offline analyzer failed"
        ):
            service.analyze_job_description_with_fallback(
                "Python Developer JD", "Gemini AI"
            )

    @patch.object(service, "analyze_job_description_with_gemini")
    @patch.object(service, "analyze_job_description")
    def test_offline_mode(self, offline_mock, gemini_mock):
        offline_mock.return_value = self.offline_analysis

        result = service.analyze_job_description_with_fallback(
            "Python Developer JD", "Rule-based (offline)"
        )

        self.assertIs(result.analysis, self.offline_analysis)
        self.assertIsNone(result.gemini_result)
        self.assertEqual(result.method, "Rule-based analyzer (offline)")
        self.assertEqual(result.warning, "")
        offline_mock.assert_called_once()
        gemini_mock.assert_not_called()


if __name__ == "__main__":
    unittest.main(verbosity=2)
