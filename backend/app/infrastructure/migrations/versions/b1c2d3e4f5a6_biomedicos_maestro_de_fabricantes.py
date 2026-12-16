"""biomedicos: maestro de fabricantes

Revision ID: b1c2d3e4f5a6
Revises: 178caafe01e9
Create Date: 2026-11-27 10:00:00.000000
"""
from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b1c2d3e4f5a6'
down_revision: str | None = '178caafe01e9'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        'fabricantes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('nombre', sa.String(length=200), nullable=False),
        sa.Column('anio_fabricacion', sa.Integer(), nullable=True),
        sa.Column('pais', sa.String(length=100), nullable=True),
        sa.Column('ciudad', sa.String(length=100), nullable=True),
        sa.Column('direccion', sa.String(length=200), nullable=True),
        sa.Column('telefono', sa.String(length=50), nullable=True),
        sa.Column('correo', sa.String(length=150), nullable=True),
        sa.Column('activo', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_fabricantes')),
        schema='biomedicos',
    )
    op.create_index(
        op.f('ix_biomedicos_fabricantes_nombre'),
        'fabricantes',
        ['nombre'],
        unique=True,
        schema='biomedicos',
    )


def downgrade() -> None:
    op.drop_index(
        op.f('ix_biomedicos_fabricantes_nombre'),
        table_name='fabricantes',
        schema='biomedicos',
    )
    op.drop_table('fabricantes', schema='biomedicos')
