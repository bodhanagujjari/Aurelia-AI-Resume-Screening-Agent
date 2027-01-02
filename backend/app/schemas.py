from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class HealthResponse(BaseModel):
    status: str
    application: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: UUID
    email: EmailStr
    role: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class JobCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1)
    requirements: dict[str, Any] = Field(default_factory=dict)
    minimum_experience_years: float | None = Field(default=None, ge=0)
    maximum_experience_years: float | None = Field(default=None, ge=0)
    analysis_engine: Literal["Gemini AI", "Rule-based (offline)"] = "Gemini AI"

    @model_validator(mode="after")
    def validate_experience_range(self):
        minimum = self.minimum_experience_years
        maximum = self.maximum_experience_years

        if minimum is not None and maximum is not None and maximum < minimum:
            raise ValueError(
                "Maximum experience cannot be less than minimum experience."
            )

        return self


class JobResponse(BaseModel):
    id: UUID
    title: str
    description: str
    requirements: dict[str, Any]
    minimum_experience_years: float | None
    maximum_experience_years: float | None
    created_at: datetime
    screening_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)


class DashboardSummaryResponse(BaseModel):
    active_jobs: int
    total_screenings: int
    total_resumes_received: int
    awaiting_review: int

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


class JobCreatedResponse(BaseModel):
    job: JobResponse
    screening_id: UUID
    analysis_method: str
    analysis_warning: str = ""
    analysis_warnings: list[str] = Field(default_factory=list)
    uncertain_requirements: list[dict[str, Any]] = Field(default_factory=list)
    model_name: str = ""

class ResumeUploadItemResponse(BaseModel):
    candidate_reference: str
    file_name: str
    status: str
    overall_score: float | None = None
    human_review_required: bool = True
    security_flags: list[str] = Field(default_factory=list)
    processing_warnings: list[str] = Field(default_factory=list)


class ResumeUploadResponse(BaseModel):
    screening_id: UUID
    status: str
    total_files: int
    processed_files: int
    successful_files: int
    failed_files: int
    successful_count: int
    failed_count: int
    results: list[ResumeUploadItemResponse]


class ScreeningCandidateResult(BaseModel):
    id: UUID
    candidate_reference: str
    file_name: str
    technical_skills_score: float
    relevant_experience_score: float
    project_experience_score: float
    role_alignment_score: float
    certifications_score: float
    overall_score: float
    evaluation_data: dict[str, Any]
    security_flags: list[str]
    processing_warnings: list[str] = Field(default_factory=list)
    human_review_required: bool
    created_at: datetime


class ScreeningStatusResponse(BaseModel):
    screening_id: UUID
    status: str
    total_files: int
    processed_files: int
    successful_files: int
    failed_files: int
    progress_percentage: float
    created_at: datetime
    started_at: datetime | None
    completed_at: datetime | None


class ScreeningResultsResponse(BaseModel):
    screening_id: UUID
    status: str
    total_files: int
    processed_files: int
    successful_files: int
    failed_files: int
    created_at: datetime
    completed_at: datetime | None
    total_count: int
    limit: int
    offset: int
    results: list[ScreeningCandidateResult]
