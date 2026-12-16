"""Entidad de dominio Fabricante (maestro de equipos biomédicos)."""
from dataclasses import dataclass


@dataclass
class Fabricante:
    nombre: str
    anio_fabricacion: int | None = None
    pais: str | None = None
    ciudad: str | None = None
    direccion: str | None = None
    telefono: str | None = None
    correo: str | None = None
    activo: bool = True
    id: int | None = None
