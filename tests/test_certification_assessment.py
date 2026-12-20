import unittest

from src.resume_agent.schemas import (
    JobDescriptionAnalysis,
    SkillRequirement,
    EvidenceStatus,
)
from src.resume_agent.evaluation.candidate_evaluator import (
    _certification_assessment,
)


class TestCertificationAssessment(unittest.TestCase):

    def setUp(self):
        self.jd = JobDescriptionAnalysis(
            job_title="Python Developer",
            required_skills=[
                SkillRequirement(skill_name="Python"),
                SkillRequirement(skill_name="SQL"),
                SkillRequirement(skill_name="Django"),
            ],
            preferred_skills=[
                SkillRequirement(skill_name="Git", required=False),
            ],
            minimum_experience_years=2,
            responsibilities=[
                "Develop Python applications",
                "Build REST APIs",
            ],
        )

    def test_unrelated_certificate_has_low_relevance(self):
        resume = (
            "Certifications\n"
            "Microsoft Excel Advanced Certificate"
        )

        score, status, items = _certification_assessment(
            original_text=resume,
            sanitized_text=resume,
            job_analysis=self.jd,
        )

        self.assertLess(
            score,
            20,
            "An unrelated Excel certificate should not receive high relevance.",
        )

    def test_relevant_certificate_has_higher_relevance(self):
        resume = (
            "Certifications\n"
            "Python Programming Certificate"
        )

        score, status, items = _certification_assessment(
            original_text=resume,
            sanitized_text=resume,
            job_analysis=self.jd,
        )

        self.assertGreater(
            score,
            20,
            "A Python certificate should receive relevant evidence credit.",
        )

    def test_certification_requires_human_verification(self):
        resume = (
            "Certifications\n"
            "Python Programming Certificate"
        )

        score, status, items = _certification_assessment(
            original_text=resume,
            sanitized_text=resume,
            job_analysis=self.jd,
        )

        self.assertEqual(status, EvidenceStatus.LIMITED)


if __name__ == "__main__":
    unittest.main(verbosity=2)
