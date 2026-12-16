"""Schemas Pydantic para fabricantes (maestro de equipos biomédicos)."""
from pydantic import BaseModel, ConfigDict, Field


class FabricanteRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    anio_fabricacion: int | None = None
    pais: str | None = None
    ciudad: str | None = None
    direccion: str | None = None
    telefono: str | None = None
    correo: str | None = None
    activo: bool


class FabricanteCreate(BaseModel):
    nombre: str = Field(min_length=2, max_length=200)
    anio_fabricacion: int | None = Field(default=None, ge=1900, le=2100)
    pais: str | None = Field(default=None, max_length=100)
    ciudad: str | None = Field(default=None, max_length=100)
    direccion: str | None = Field(default=None, max_length=200)
    telefono: str | None = Field(default=None, max_length=50)
    correo: str | None = Field(default=None, max_length=150)
    activo: bool = True


class FabricanteUpdate(FabricanteCreate):
    pass
