import unittest

from src.resume_agent.schemas import (
    JobDescriptionAnalysis,
    SkillRequirement,
)
from src.resume_agent.evaluation.candidate_evaluator import (
    _role_alignment,
)


class TestRoleAlignment(unittest.TestCase):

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
                "Build and maintain REST APIs",
                "Write SQL queries and work with databases",
            ],
        )

    def test_unrelated_excel_project_has_low_alignment(self):
        score, status, explanation = _role_alignment(
            self.jd,
            [
                "Created and maintained an Excel attendance tracker."
            ],
        )

        self.assertLess(
            score,
            20,
            "An unrelated Excel project should not receive high role alignment.",
        )

    def test_python_django_project_has_good_alignment(self):
        score, status, explanation = _role_alignment(
            self.jd,
            [
                "Developed Python applications using Django and SQL.",
                "Built REST APIs and maintained database queries.",
            ],
        )

        self.assertGreaterEqual(
            score,
            40,
            "Relevant Python and Django evidence should receive good alignment.",
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
