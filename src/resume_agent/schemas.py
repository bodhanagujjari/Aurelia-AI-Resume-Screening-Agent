
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, model_validator


# -----------------------------------------
# 1. Evidence status and classification
# -----------------------------------------

class EvidenceStatus(str, Enum):
    EVIDENCED = "Evidenced"
    LIMITED = "Limited evidence"
    NOT_EVIDENCED = "Not evidenced"


class EvidenceDepth(str, Enum):
    APPLIED = "Applied Implementation Evidence"
    KEYWORD_ONLY = "Keyword Mention Only"


# -----------------------------------------
# 2. Job description schemas
# -----------------------------------------

class SkillRequirement(BaseModel):
    skill_name: str
    required: bool = True
    importance: str = "Medium"


class JobDescriptionAnalysis(BaseModel):
    job_title: str
    required_skills: list[SkillRequirement] = Field(default_factory=list)
    preferred_skills: list[SkillRequirement] = Field(default_factory=list)
    minimum_experience_years: Optional[float] = None
    maximum_experience_years: Optional[float] = None
    education_requirements: list[str] = Field(default_factory=list)
    responsibilities: list[str] = Field(default_factory=list)
    qualifications: list[str] = Field(default_factory=list)


# -----------------------------------------
# 3. Sanitized resume schema
# -----------------------------------------

class SanitizedResume(BaseModel):
    candidate_id: str
    sanitized_text: str
    extracted_skills: list[str] = Field(default_factory=list)
    redaction_count: int = 0
    security_flags: list[str] = Field(default_factory=list)


# -----------------------------------------
# 4. Evidence and evaluation schemas
# -----------------------------------------

class EvidenceItem(BaseModel):
    requirement: str
    status: EvidenceStatus
    exact_quote: Optional[str] = None
    evidence_depth: Optional[EvidenceDepth] = None
    explanation: str = ""


class BranchEvaluation(BaseModel):
    branch_name: str
    evidence_items: list[EvidenceItem] = Field(default_factory=list)
    summary: str = ""


class CandidateEvaluation(BaseModel):
    skill_evaluation: BranchEvaluation
    experience_evaluation: BranchEvaluation
    requirement_evaluation: BranchEvaluation
    interview_questions: list[str] = Field(default_factory=list)


# -----------------------------------------
# 5. Configurable scoring weights
# -----------------------------------------

class ScoreWeights(BaseModel):
    technical_skills: float = Field(default=40, ge=0, le=100)
    relevant_experience: float = Field(default=25, ge=0, le=100)
    project_experience: float = Field(default=15, ge=0, le=100)
    role_alignment: float = Field(default=15, ge=0, le=100)
    certifications: float = Field(default=5, ge=0, le=100)

    @model_validator(mode="after")
    def validate_total_weight(self):
        total = (
            self.technical_skills
            + self.relevant_experience
            + self.project_experience
            + self.role_alignment
            + self.certifications
        )

        if abs(total - 100) > 0.001:
            raise ValueError(
                f"Scoring weights must total 100. Current total: {total}"
            )

        return self


# -----------------------------------------
# 6. Candidate scoring schema
# -----------------------------------------

class CandidateScore(BaseModel):
    technical_skills_score: float = Field(ge=0, le=100)
    relevant_experience_score: float = Field(ge=0, le=100)
    project_experience_score: float = Field(ge=0, le=100)
    role_alignment_score: float = Field(ge=0, le=100)
    certifications_score: float = Field(ge=0, le=100)

    weights: ScoreWeights = Field(default_factory=ScoreWeights)
    overall_score: float = Field(ge=0, le=100)


# -----------------------------------------
# 7. Final candidate report
# -----------------------------------------

class CandidateReport(BaseModel):
    candidate_id: str
    evaluation: CandidateEvaluation
    score: CandidateScore
    security_flags: list[str] = Field(default_factory=list)
    human_review_required: bool = True
    recommendation_note: str = (
        "Decision support only. Final hiring decisions "
        "must be made by a human reviewer."
    )


# -----------------------------------------
# 8. Complete screening report
# -----------------------------------------

class ScreeningReport(BaseModel):
    job_title: str
    candidates: list[CandidateReport] = Field(default_factory=list)
    human_review_required: bool = True
