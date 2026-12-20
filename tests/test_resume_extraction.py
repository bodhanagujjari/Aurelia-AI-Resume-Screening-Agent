import unittest

from src.resume_agent.analysis.resume_analyzer import (
    extract_experience_statements,
    extract_project_statements,
)


class TestResumeExtraction(unittest.TestCase):

    def test_summary_duration_is_not_professional_experience(self):
        resume = """
        Professional Summary
        Python Developer with 3 years of experience.

        Education
        B.Tech Computer Science, 2024

        Projects
        Developed a Python application.
        """

        statements = extract_experience_statements(resume)

        self.assertFalse(
            any("3 years" in line for line in statements),
            "A summary duration alone should not be treated as professional experience.",
        )

    def test_genuine_work_experience_is_extracted(self):
        resume = """
        Professional Summary
        Python Developer with 3 years of experience.

        Work Experience
        Developed and maintained Python applications.
        Used SQL for database operations.

        Education
        B.Tech Computer Science.
        """

        statements = extract_experience_statements(resume)

        self.assertIn(
            "Developed and maintained Python applications.",
            statements,
        )
        self.assertNotIn(
            "Python Developer with 3 years of experience.",
            statements,
        )

    def test_common_project_heading_variations_are_supported(self):
        headings = [
            "Key Projects",
            "Selected Projects",
            "Project Experience",
        ]

        for heading in headings:
            with self.subTest(heading=heading):
                resume = (
                    f"{heading}\n"
                    "Developed a Python application using Django.\n\n"
                    "Education\n"
                    "B.Tech Computer Science."
                )

                statements = extract_project_statements(resume)

                self.assertIn(
                    "Developed a Python application using Django.",
                    statements,
                )
    def test_project_extraction_excludes_unrelated_sections(self):
        resume = """
        Professional Summary
        Developed strong communication skills.

        Work Experience
        Created monthly reports using Excel.

        Projects
        Built a Python-based resume screening application.
        """

        statements = extract_project_statements(resume)

        self.assertEqual(
            statements,
            ["Built a Python-based resume screening application."],
            "Only project-section statements should be extracted.",
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
