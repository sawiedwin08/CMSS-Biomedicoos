"""Plantillas de texto reutilizables para campos del equipo (RF-003/005).

Se usan para guardar y reutilizar contenidos de texto largos, como las
recomendaciones del fabricante o la descripción funcional. `categoria`
distingue a qué campo pertenece la plantilla.
"""
from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.db.base import Base
from app.infrastructure.models.mixins import TimestampMixin


class PlantillaTexto(Base, TimestampMixin):
    __tablename__ = "plantillas_texto"
    __table_args__ = {"schema": "biomedicos"}

    id: Mapped[int] = mapped_column(primary_key=True)
    categoria: Mapped[str] = mapped_column(String(50), index=True)
    nombre: Mapped[str] = mapped_column(String(200))
    contenido: Mapped[str] = mapped_column(Text, default="")
