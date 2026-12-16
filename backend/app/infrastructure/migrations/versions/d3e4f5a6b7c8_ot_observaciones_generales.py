"""biomedicos: orden de trabajo observaciones generales

Revision ID: d3e4f5a6b7c8
Revises: c2d3e4f5a6b7
Create Date: 2026-11-27 11:30:00.000000
"""
from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd3e4f5a6b7c8'
down_revision: str | None = 'c2d3e4f5a6b7'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        'ordenes_trabajo',
        sa.Column('observaciones_generales', sa.Text(), nullable=True),
        schema='biomedicos',
    )


def downgrade() -> None:
    op.drop_column('ordenes_trabajo', 'observaciones_generales', schema='biomedicos')
