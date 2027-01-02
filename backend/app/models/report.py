from sqlalchemy import DateTime, ForeignKey, String, func, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from uuid import uuid4

from backend.app.core.database import Base


class Report(Base):
    __tablename__ = "reports"

    id: Mapped[object] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    screening_id: Mapped[object] = mapped_column(Uuid(as_uuid=True), ForeignKey("screenings.id"), nullable=False, index=True)
    generated_by_user_id: Mapped[object | None] = mapped_column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=True)
    report_type: Mapped[str] = mapped_column(String(20), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    created_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    screening = relationship("Screening", back_populates="reports")
    generated_by = relationship("User", back_populates="reports")
