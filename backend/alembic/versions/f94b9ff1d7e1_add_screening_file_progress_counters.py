"""add screening file progress counters

Revision ID: f94b9ff1d7e1
Revises: f84aa8a19384
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f94b9ff1d7e1"
down_revision: Union[str, Sequence[str], None] = "f84aa8a19384"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "screenings",
        sa.Column("total_files", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "screenings",
        sa.Column("processed_files", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "screenings",
        sa.Column("successful_files", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "screenings",
        sa.Column("failed_files", sa.Integer(), server_default="0", nullable=False),
    )

    op.create_check_constraint(
        "ck_screenings_file_counts_nonnegative",
        "screenings",
        "total_files >= 0 AND processed_files >= 0 "
        "AND successful_files >= 0 AND failed_files >= 0",
    )

    op.create_check_constraint(
        "ck_screenings_processed_not_exceed_total",
        "screenings",
        "processed_files <= total_files",
    )

    op.create_check_constraint(
        "ck_screenings_processed_count_consistency",
        "screenings",
        "processed_files = successful_files + failed_files",
    )


def downgrade() -> None:
    op.drop_constraint(
        "ck_screenings_processed_count_consistency",
        "screenings",
        type_="check",
    )
    op.drop_constraint(
        "ck_screenings_processed_not_exceed_total",
        "screenings",
        type_="check",
    )
    op.drop_constraint(
        "ck_screenings_file_counts_nonnegative",
        "screenings",
        type_="check",
    )

    op.drop_column("screenings", "failed_files")
    op.drop_column("screenings", "successful_files")
    op.drop_column("screenings", "processed_files")
    op.drop_column("screenings", "total_files")