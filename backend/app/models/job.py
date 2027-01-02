from sqlalchemy import DateTime, ForeignKey, String, Text, JSON, Float, func, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from uuid import uuid4

from backend.app.core.database import Base


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[object] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    created_by_user_id: Mapped[object] = mapped_column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    requirements: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    minimum_experience_years: Mapped[float | None] = mapped_column(Float, nullable=True)
    maximum_experience_years: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    created_by = relationship("User", back_populates="jobs")
    screenings = relationship("Screening", back_populates="job")

