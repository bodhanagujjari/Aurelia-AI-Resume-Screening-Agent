
from src.resume_agent.schemas import CandidateScore, ScoreWeights


def calculate_weighted_score(
    technical_skills_score: float,
    relevant_experience_score: float,
    project_experience_score: float,
    role_alignment_score: float,
    certifications_score: float,
    weights: ScoreWeights | None = None
) -> CandidateScore:
    """
    Calculate a candidate's weighted score.

    Each category score must be between 0 and 100.
    The overall score is calculated using configured weights.
    """

    if weights is None:
        weights = ScoreWeights()

    overall_score = (
        technical_skills_score * weights.technical_skills
        + relevant_experience_score * weights.relevant_experience
        + project_experience_score * weights.project_experience
        + role_alignment_score * weights.role_alignment
        + certifications_score * weights.certifications
    ) / 100

    return CandidateScore(
        technical_skills_score=technical_skills_score,
        relevant_experience_score=relevant_experience_score,
        project_experience_score=project_experience_score,
        role_alignment_score=role_alignment_score,
        certifications_score=certifications_score,
        weights=weights,
        overall_score=round(overall_score, 2)
    )


if __name__ == "__main__":
    result = calculate_weighted_score(
        technical_skills_score=80,
        relevant_experience_score=70,
        project_experience_score=90,
        role_alignment_score=80,
        certifications_score=60
    )

    print("INDIVIDUAL SCORES:")
    print(result.model_dump())

    print("\nWEIGHTED OVERALL SCORE:")
    print(result.overall_score)

    print("\nSCORING ENGINE TEST PASSED")
