from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, String, JSON, Float, UniqueConstraint, func, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from uuid import uuid4

from backend.app.core.database import Base


class ScreeningResult(Base):
    __tablename__ = "screening_results"
    __table_args__ = (
        UniqueConstraint("screening_id", "candidate_reference", name="uq_screening_candidate_reference"),
        CheckConstraint("technical_skills_score BETWEEN 0 AND 100", name="ck_result_technical_score"),
        CheckConstraint("relevant_experience_score BETWEEN 0 AND 100", name="ck_result_experience_score"),
        CheckConstraint("project_experience_score BETWEEN 0 AND 100", name="ck_result_project_score"),
        CheckConstraint("role_alignment_score BETWEEN 0 AND 100", name="ck_result_alignment_score"),
        CheckConstraint("certifications_score BETWEEN 0 AND 100", name="ck_result_certifications_score"),
        CheckConstraint("overall_score BETWEEN 0 AND 100", name="ck_result_overall_score"),
    )

    id: Mapped[object] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    screening_id: Mapped[object] = mapped_column(Uuid(as_uuid=True), ForeignKey("screenings.id"), nullable=False, index=True)
    candidate_id: Mapped[object] = mapped_column(Uuid(as_uuid=True), ForeignKey("candidates.id"), nullable=False, index=True)
    candidate_reference: Mapped[str] = mapped_column(String(30), nullable=False)
    technical_skills_score: Mapped[float] = mapped_column(Float, nullable=False)
    relevant_experience_score: Mapped[float] = mapped_column(Float, nullable=False)
    project_experience_score: Mapped[float] = mapped_column(Float, nullable=False)
    role_alignment_score: Mapped[float] = mapped_column(Float, nullable=False)
    certifications_score: Mapped[float] = mapped_column(Float, nullable=False)
    overall_score: Mapped[float] = mapped_column(Float, nullable=False)
    evaluation_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    security_flags: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    human_review_required: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    screening = relationship("Screening", back_populates="results")
    candidate = relationship("Candidate", back_populates="screening_results")
