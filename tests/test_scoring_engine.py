import unittest
from pydantic import ValidationError

from src.resume_agent.schemas import ScoreWeights
from src.resume_agent.evaluation.scoring_engine import (
    calculate_weighted_score,
)


class TestScoringEngine(unittest.TestCase):

    def test_default_weights_total_100(self):
        weights = ScoreWeights()

        total = (
            weights.technical_skills
            + weights.relevant_experience
            + weights.project_experience
            + weights.role_alignment
            + weights.certifications
        )

        self.assertEqual(total, 100)

    def test_default_weights_are_correct(self):
        weights = ScoreWeights()

        self.assertEqual(weights.technical_skills, 40)
        self.assertEqual(weights.relevant_experience, 25)
        self.assertEqual(weights.project_experience, 15)
        self.assertEqual(weights.role_alignment, 15)
        self.assertEqual(weights.certifications, 5)

    def test_weighted_score_calculation(self):
        result = calculate_weighted_score(
            technical_skills_score=80,
            relevant_experience_score=70,
            project_experience_score=90,
            role_alignment_score=80,
            certifications_score=60,
        )

        self.assertEqual(result.overall_score, 78.0)

    def test_perfect_scores_produce_100(self):
        result = calculate_weighted_score(
            technical_skills_score=100,
            relevant_experience_score=100,
            project_experience_score=100,
            role_alignment_score=100,
            certifications_score=100,
        )

        self.assertEqual(result.overall_score, 100.0)

    def test_zero_scores_produce_zero(self):
        result = calculate_weighted_score(
            technical_skills_score=0,
            relevant_experience_score=0,
            project_experience_score=0,
            role_alignment_score=0,
            certifications_score=0,
        )

        self.assertEqual(result.overall_score, 0.0)

    def test_technical_skills_weight_is_40_percent(self):
        result = calculate_weighted_score(
            technical_skills_score=100,
            relevant_experience_score=0,
            project_experience_score=0,
            role_alignment_score=0,
            certifications_score=0,
        )

        self.assertEqual(result.overall_score, 40.0)

    def test_invalid_weights_are_rejected(self):
        with self.assertRaises(ValidationError):
            ScoreWeights(
                technical_skills=50,
                relevant_experience=25,
                project_experience=15,
                role_alignment=15,
                certifications=5,
            )

    def test_category_score_above_100_is_rejected(self):
        with self.assertRaises(ValidationError):
            calculate_weighted_score(
                technical_skills_score=120,
                relevant_experience_score=70,
                project_experience_score=90,
                role_alignment_score=80,
                certifications_score=60,
            )

    def test_negative_category_score_is_rejected(self):
        with self.assertRaises(ValidationError):
            calculate_weighted_score(
                technical_skills_score=-10,
                relevant_experience_score=70,
                project_experience_score=90,
                role_alignment_score=80,
                certifications_score=60,
            )


if __name__ == "__main__":
    unittest.main()
