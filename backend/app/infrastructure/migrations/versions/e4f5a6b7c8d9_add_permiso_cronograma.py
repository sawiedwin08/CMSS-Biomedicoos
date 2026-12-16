"""Add permiso cronograma (biomédicos)

Revision ID: e4f5a6b7c8d9
Revises: d3e4f5a6b7c8
Create Date: 2026-11-27 12:30:00.000000
"""
from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = 'e4f5a6b7c8d9'
down_revision: str | None = 'd3e4f5a6b7c8'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 1) Crear el permiso (si no existe)
    op.execute(
        sa.text(
            """
            INSERT INTO permisos (modulo, accion, codigo, descripcion)
            VALUES ('cronograma', 'ver', 'cronograma:ver',
                    'Ver el cronograma anual de mantenimiento y calibración')
            ON CONFLICT (codigo) DO NOTHING
            """
        )
    )

    # 2) Asignarlo a los roles que ya pueden ver mantenimiento
    asignaciones = [
        "admin",
        "coordinador",
        "ingeniero_biomedico",
        "tecnico",
        "consulta",
    ]
    for rol_nombre in asignaciones:
        op.execute(
            sa.text(
                f"""
                INSERT INTO rol_permiso (rol_id, permiso_id)
                SELECT r.id, p.id
                FROM roles r, permisos p
                WHERE r.nombre = '{rol_nombre}' AND p.codigo = 'cronograma:ver'
                ON CONFLICT DO NOTHING
                """
            )
        )


def downgrade() -> None:
    op.execute(
        sa.text(
            "DELETE FROM rol_permiso WHERE permiso_id IN "
            "(SELECT id FROM permisos WHERE codigo = 'cronograma:ver')"
        )
    )
    op.execute(sa.text("DELETE FROM permisos WHERE codigo = 'cronograma:ver'"))
