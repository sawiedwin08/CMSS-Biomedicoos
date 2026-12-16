"""biomedicos: plantillas de texto reutilizables (recomendaciones / descripción funcional)

Revision ID: f5a6b7c8d9e0
Revises: e4f5a6b7c8d9
Create Date: 2026-12-11 00:00:00.000000
"""
from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = 'f5a6b7c8d9e0'
down_revision: str | None = 'e4f5a6b7c8d9'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        'plantillas_texto',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('categoria', sa.String(50), nullable=False),
        sa.Column('nombre', sa.String(200), nullable=False),
        sa.Column('contenido', sa.Text(), nullable=False, server_default=''),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        schema='biomedicos',
    )
    # Único por (categoría, nombre): el mismo nombre puede existir en categorías distintas.
    op.create_index(
        'ix_plantillas_texto_categoria_nombre',
        'plantillas_texto',
        ['categoria', 'nombre'],
        unique=True,
        schema='biomedicos',
    )


def downgrade() -> None:
    op.drop_index(
        'ix_plantillas_texto_categoria_nombre',
        table_name='plantillas_texto',
        schema='biomedicos',
    )
    op.drop_table('plantillas_texto', schema='biomedicos')
