"""add file_type to documents

Revision ID: f9a0b1c2d3e4
Revises: e8f9a0b1c2d3
Create Date: 2026-07-06 09:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f9a0b1c2d3e4"
down_revision: Union[str, Sequence[str], None] = "e8f9a0b1c2d3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "documents",
        sa.Column(
            "file_type",
            sa.String(),
            nullable=False,
            server_default="pdf",
        ),
    )
    op.alter_column("documents", "file_type", server_default=None)


def downgrade() -> None:
    op.drop_column("documents", "file_type")
