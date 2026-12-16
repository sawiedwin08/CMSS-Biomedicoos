"""biomedicos: equipo periodicidad de calibracion

Revision ID: c2d3e4f5a6b7
Revises: b1c2d3e4f5a6
Create Date: 2026-11-27 10:30:00.000000
"""
from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c2d3e4f5a6b7'
down_revision: str | None = 'b1c2d3e4f5a6'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        'equipos',
        sa.Column('periodicidad_calibracion', sa.String(length=100), nullable=True),
        schema='biomedicos',
    )


def downgrade() -> None:
    op.drop_column('equipos', 'periodicidad_calibracion', schema='biomedicos')
