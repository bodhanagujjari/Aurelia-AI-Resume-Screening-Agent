import unittest

from src.resume_agent.schemas import (
    JobDescriptionAnalysis,
    SkillRequirement,
    EvidenceStatus,
)
from src.resume_agent.evaluation.candidate_evaluator import (
    _experience_assessment,
    _project_assessment,
    _role_alignment,
)


def python_developer_jd():
    return JobDescriptionAnalysis(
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


class TestCandidateEvaluatorBaseline(unittest.TestCase):

    def test_python_project_is_relevant(self):
        score, status, projects = _project_assessment(
            [
                "Developed a web application using Python and Django."
            ],
            python_developer_jd(),
        )

        self.assertGreater(score, 0)
        self.assertEqual(status, EvidenceStatus.EVIDENCED)
        self.assertEqual(len(projects), 1)

    def test_unrelated_excel_project_should_not_score_high(self):
        score, status, projects = _project_assessment(
            [
                "Created an Excel invoice reconciliation spreadsheet."
            ],
            python_developer_jd(),
        )

        self.assertLess(
            score,
            50,
            "An unrelated Excel project should not receive a high score.",
        )

    def test_unrelated_five_year_experience_is_not_relevant(self):
        score, status, explanation, evidence = _experience_assessment(
            [
                "Worked as an Accounts Executive for 5 years.",
                "Managed invoice processing and financial records.",
            ],
            python_developer_jd(),
        )

        self.assertEqual(score, 0)
        self.assertEqual(status, EvidenceStatus.LIMITED)
        self.assertIn("total experience", explanation.lower())

    def test_developer_title_alone_is_not_relevant_experience(self):
        score, status, explanation, evidence = _experience_assessment(
            [
                "Full Stack Developer with 5 years of experience."
            ],
            python_developer_jd(),
        )

        self.assertEqual(score, 0)
        self.assertEqual(status, EvidenceStatus.LIMITED)

    def test_unrelated_evidence_should_have_low_role_alignment(self):
        score, status, explanation = _role_alignment(
            python_developer_jd(),
            [
                "Processed invoices and maintained financial records.",
                "Created Excel spreadsheets for accounting.",
            ],
        )

        self.assertLess(
            score,
            20,
            "Unrelated accounting evidence should not strongly align with Python development.",
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
