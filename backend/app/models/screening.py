
from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    JSON,
    func,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from uuid import uuid4

from backend.app.core.database import Base


class Screening(Base):
    __tablename__ = "screenings"

    __table_args__ = (
        CheckConstraint(
            "status IN ('QUEUED', 'PROCESSING', 'COMPLETED', 'PARTIAL', 'FAILED')",
            name="ck_screenings_status",
        ),
        CheckConstraint(
            "total_files >= 0 AND processed_files >= 0 "
            "AND successful_files >= 0 AND failed_files >= 0",
            name="ck_screenings_file_counts_nonnegative",
        ),
        CheckConstraint(
            "processed_files <= total_files",
            name="ck_screenings_processed_not_exceed_total",
        ),
        CheckConstraint(
            "processed_files = successful_files + failed_files",
            name="ck_screenings_processed_count_consistency",
        ),
    )

    id: Mapped[object] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid4
    )
    job_id: Mapped[object] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("jobs.id"), nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(
        String(20), default="QUEUED", nullable=False
    )
    job_analysis: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    total_files: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    processed_files: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    successful_files: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    failed_files: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )

    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    started_at: Mapped[DateTime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    completed_at: Mapped[DateTime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    job = relationship("Job", back_populates="screenings")
    results = relationship("ScreeningResult", back_populates="screening")
    reports = relationship("Report", back_populates="screening")
