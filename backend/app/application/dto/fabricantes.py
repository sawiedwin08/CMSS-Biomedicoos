"""DTOs de gestión de fabricantes (maestro de equipos biomédicos)."""
from dataclasses import dataclass


@dataclass
class DatosFabricante:
    nombre: str
    anio_fabricacion: int | None = None
    pais: str | None = None
    ciudad: str | None = None
    direccion: str | None = None
    telefono: str | None = None
    correo: str | None = None
    activo: bool = True
