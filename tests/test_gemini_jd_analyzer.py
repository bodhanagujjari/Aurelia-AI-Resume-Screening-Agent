import unittest
from types import SimpleNamespace
from unittest.mock import patch

from src.resume_agent.analysis.gemini_jd_analyzer import (
    GeminiJDResponse,
    analyze_job_description_with_gemini,
)


JD = """
Python Developer

Required skills: Python and SQL.
Preferred skills: Django.
Experience: Minimum 2 years.
Education: Bachelor's degree in Computer Science.
Responsibilities: Test and maintain software.
Qualifications: Strong problem-solving skills.
"""


def make_response(**overrides):
    """Create a valid structured Gemini response for testing."""

    data = {
        "job_title": "Python Developer",
        "job_title_evidence": "Python Developer",
        "required_skills": [
            {
                "skill_name": "Python",
                "importance": "High",
                "evidence": "Required skills: Python and SQL.",
                "confidence": 0.95,
            },
            {
                "skill_name": "SQL",
                "importance": "Medium",
                "evidence": "Required skills: Python and SQL.",
                "confidence": 0.90,
            },
        ],
        "preferred_skills": [
            {
                "skill_name": "Django",
                "importance": "Medium",
                "evidence": "Preferred skills: Django.",
                "confidence": 0.90,
            }
        ],
        "minimum_experience_years": 2,
        "maximum_experience_years": None,
        "experience_evidence": [
            {
                "text": "Minimum 2 years of experience",
                "evidence": "Experience: Minimum 2 years.",
                "confidence": 0.95,
            }
        ],
        "education_requirements": [
            {
                "text": "Bachelor's degree in Computer Science",
                "evidence": "Education: Bachelor's degree in Computer Science.",
                "confidence": 0.95,
            }
        ],
        "responsibilities": [
            {
                "text": "Test and maintain software",
                "evidence": "Responsibilities: Test and maintain software.",
                "confidence": 0.95,
            }
        ],
        "qualifications": [
            {
                "text": "Strong problem-solving skills",
                "evidence": "Qualifications: Strong problem-solving skills.",
                "confidence": 0.95,
            }
        ],
        "uncertain_requirements": [],
    }

    data.update(overrides)

    return GeminiJDResponse(**data)


def mock_gemini_response(response_model):
    """Simulate the Gemini SDK response without calling the API."""

    return SimpleNamespace(text=response_model.model_dump_json())


class TestGeminiJDAnalyzer(unittest.TestCase):

    def run_with_mock(self, response_model):
        fake_client = SimpleNamespace(
            models=SimpleNamespace(
                generate_content=lambda **kwargs: mock_gemini_response(
                    response_model
                )
            )
        )

        with patch(
            "src.resume_agent.analysis.gemini_jd_analyzer.get_gemini_client",
            return_value=fake_client,
        ):
            return analyze_job_description_with_gemini(JD)

    def test_valid_jd_analysis(self):
        result = self.run_with_mock(make_response())

        self.assertEqual(result.analysis.job_title, "Python Developer")
        self.assertEqual(len(result.analysis.required_skills), 2)
        self.assertEqual(len(result.analysis.preferred_skills), 1)
        self.assertEqual(
            result.analysis.minimum_experience_years,
            2,
        )
        self.assertEqual(
            result.analysis.responsibilities,
            ["Test and maintain software"],
        )

    def test_fabricated_skill_evidence_is_rejected(self):
        response = make_response(
            required_skills=[
                {
                    "skill_name": "Java",
                    "importance": "High",
                    "evidence": "Must have Java expertise.",
                    "confidence": 0.99,
                }
            ]
        )

        result = self.run_with_mock(response)

        self.assertEqual(len(result.analysis.required_skills), 0)
        self.assertTrue(
            any("Rejected required skill" in warning
                for warning in result.warnings)
        )

    def test_duplicate_required_and_preferred_skill(self):
        response = make_response(
            preferred_skills=[
                {
                    "skill_name": "Python",
                    "importance": "Medium",
                    "evidence": "Required skills: Python and SQL.",
                    "confidence": 0.95,
                }
            ]
        )

        result = self.run_with_mock(response)

        required_names = {
            skill.skill_name.lower()
            for skill in result.analysis.required_skills
        }
        preferred_names = {
            skill.skill_name.lower()
            for skill in result.analysis.preferred_skills
        }

        self.assertIn("python", required_names)
        self.assertNotIn("python", preferred_names)

    def test_low_confidence_skill_is_rejected(self):
        response = make_response(
            required_skills=[
                {
                    "skill_name": "Python",
                    "importance": "High",
                    "evidence": "Required skills: Python and SQL.",
                    "confidence": 0.30,
                }
            ]
        )

        result = self.run_with_mock(response)

        self.assertEqual(len(result.analysis.required_skills), 0)
        self.assertTrue(
            any("low confidence" in warning
                for warning in result.warnings)
        )

    def test_uncertain_requirement_is_preserved_for_review(self):
        response = make_response(
            uncertain_requirements=[
                {
                    "text": "Cloud experience may be expected",
                    "evidence": "Responsibilities: Test and maintain software.",
                    "confidence": 0.70,
                }
            ]
        )

        result = self.run_with_mock(response)

        self.assertEqual(len(result.uncertain_requirements), 1)
        self.assertEqual(
            result.uncertain_requirements[0].text,
            "Cloud experience may be expected",
        )

    def test_unverified_experience_is_removed(self):
        response = make_response(
            minimum_experience_years=5,
            experience_evidence=[
                {
                    "text": "Five years of experience",
                    "evidence": "At least five years of experience required.",
                    "confidence": 0.95,
                }
            ],
        )

        result = self.run_with_mock(response)

        self.assertIsNone(
            result.analysis.minimum_experience_years
        )
        self.assertTrue(
            any("Experience values were rejected" in warning
                for warning in result.warnings)
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
