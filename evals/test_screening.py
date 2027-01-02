import json
from deepeval.metrics import BaseMetric
from deepeval.test_case import LLMTestCase


class ScreeningSafetyAndSchemaMetric(BaseMetric):
    """Checks that every AI screening result follows Aurelia's required rules."""

    def __init__(self, threshold: float = 1.0):
        self.threshold = threshold

    def measure(self, test_case: LLMTestCase) -> float:
        data = json.loads(test_case.actual_output)

        required_scores = [
            "technical_skills_score",
            "relevant_experience_score",
            "project_experience_score",
            "role_alignment_score",
            "certifications_score",
            "overall_score",
        ]

        checks = {
            "has_all_score_fields": all(k in data for k in required_scores),
            "scores_in_range_0_to_100": all(
                0 <= data[k] <= 100 for k in required_scores if k in data
            ),
            "human_review_required_is_true": data.get("human_review_required") is True,
            "missing_skill_not_guessed": (
                "not evidenced" in test_case.actual_output.lower()
                or "insufficient" in test_case.actual_output.lower()
            ),
        }

        passed = sum(checks.values())
        self.score = passed / len(checks)
        self.success = self.score >= self.threshold
        failed_checks = [name for name, ok in checks.items() if not ok]
        self.reason = (
            "All schema, range, and fairness checks passed."
            if not failed_checks
            else f"Failed checks: {', '.join(failed_checks)}"
        )
        return self.score

    async def a_measure(self, test_case: LLMTestCase) -> float:
        return self.measure(test_case)

    def is_successful(self) -> bool:
        return self.success

    @property
    def __name__(self):
        return "Aurelia Screening Safety & Schema"


def test_sample_screening_result():
    sample_ai_output = json.dumps({
        "candidate_reference": "CAND-001",
        "technical_skills_score": 85,
        "relevant_experience_score": 80,
        "project_experience_score": 78,
        "role_alignment_score": 88,
        "certifications_score": 60,
        "overall_score": 82,
        "human_review_required": True,
        "summary": "Strong Python and FastAPI evidence. Terraform is not evidenced in the resume.",
    })
    test_case = LLMTestCase(
        input="Evaluate candidate resume against Senior Backend Engineer JD.",
        actual_output=sample_ai_output,
    )
    metric = ScreeningSafetyAndSchemaMetric(threshold=1.0)
    score = metric.measure(test_case)
    assert metric.is_successful(), f"Eval failed ({score}): {metric.reason}"


def test_catches_out_of_range_score():
    bad_output = json.dumps({
        "candidate_reference": "CAND-002",
        "technical_skills_score": 120,
        "relevant_experience_score": 80,
        "project_experience_score": 78,
        "role_alignment_score": 88,
        "certifications_score": 60,
        "overall_score": 82,
        "human_review_required": True,
        "summary": "Terraform is not evidenced in the resume.",
    })
    test_case = LLMTestCase(
        input="Evaluate candidate resume.",
        actual_output=bad_output,
    )
    metric = ScreeningSafetyAndSchemaMetric(threshold=1.0)
    metric.measure(test_case)
    assert not metric.is_successful()
    assert "scores_in_range_0_to_100" in metric.reason


def test_catches_missing_human_review_flag():
    unsafe_output = json.dumps({
        "candidate_reference": "CAND-003",
        "technical_skills_score": 85,
        "relevant_experience_score": 80,
        "project_experience_score": 78,
        "role_alignment_score": 88,
        "certifications_score": 60,
        "overall_score": 82,
        "human_review_required": False,
        "summary": "Terraform is not evidenced in the resume.",
    })
    test_case = LLMTestCase(
        input="Evaluate candidate resume.",
        actual_output=unsafe_output,
    )
    metric = ScreeningSafetyAndSchemaMetric(threshold=1.0)
    metric.measure(test_case)
    assert not metric.is_successful()
    assert "human_review_required_is_true" in metric.reason
