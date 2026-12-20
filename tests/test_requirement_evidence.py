import unittest

from src.resume_agent.evaluation.candidate_evaluator import (
    _requirement_evidence_items,
)
from src.resume_agent.schemas import EvidenceStatus


class TestRequirementEvidence(unittest.TestCase):

    def test_one_skill_does_not_prove_multiple_skills(self):
        resume = "Python"

        items = _requirement_evidence_items(
            original_text=resume,
            sanitized_text=resume,
            requirements=["Python, Django, and SQL"],
            evidence_lines=["Python"],
            category="Technical Skills",
        )

        self.assertEqual(len(items), 1)

        self.assertEqual(
            items[0].status,
            EvidenceStatus.LIMITED,
            "Mentioning Python alone should not establish all three skills.",
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
