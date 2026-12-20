import unittest

from src.resume_agent.schemas import (
    JobDescriptionAnalysis,
    SkillRequirement,
)
from src.resume_agent.evaluation.candidate_evaluator import (
    _project_assessment,
)


class TestProjectRelevance(unittest.TestCase):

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

    def test_excel_tracker_is_not_a_python_development_project(self):
        score, status, projects = _project_assessment(
            ["Created a developer attendance tracker in Excel."],
            self.jd,
        )

        self.assertLess(
            score,
            50,
            "An Excel tracker should not receive a high Python project score.",
        )

    def test_python_django_project_is_relevant(self):
        score, status, projects = _project_assessment(
            ["Developed a Python web application using Django and SQL."],
            self.jd,
        )

        self.assertGreaterEqual(
            score,
            70,
            "A project using required Python development skills should score well.",
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
