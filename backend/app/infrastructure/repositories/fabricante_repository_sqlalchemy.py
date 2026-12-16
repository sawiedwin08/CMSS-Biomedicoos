"""Implementación SQLAlchemy del puerto FabricanteRepository."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.entities.fabricante import Fabricante
from app.domain.exceptions import RecursoNoEncontrado
from app.infrastructure.models.fabricante import Fabricante as FabricanteModel


class FabricanteRepositorySQLAlchemy:
    def __init__(self, session: Session) -> None:
        self._session = session

    @staticmethod
    def _a_entidad(model: FabricanteModel) -> Fabricante:
        return Fabricante(
            id=model.id,
            nombre=model.nombre,
            anio_fabricacion=model.anio_fabricacion,
            pais=model.pais,
            ciudad=model.ciudad,
            direccion=model.direccion,
            telefono=model.telefono,
            correo=model.correo,
            activo=model.activo,
        )

    def listar(self) -> list[Fabricante]:
        models = self._session.scalars(
            select(FabricanteModel).order_by(FabricanteModel.nombre)
        )
        return [self._a_entidad(m) for m in models]

    def obtener_por_id(self, fabricante_id: int) -> Fabricante | None:
        model = self._session.get(FabricanteModel, fabricante_id)
        return self._a_entidad(model) if model else None

    def existe_nombre(self, nombre: str, excluir_id: int | None = None) -> bool:
        stmt = select(FabricanteModel.id).where(FabricanteModel.nombre == nombre)
        if excluir_id is not None:
            stmt = stmt.where(FabricanteModel.id != excluir_id)
        return self._session.scalar(stmt) is not None

    def crear(self, fabricante: Fabricante) -> Fabricante:
        model = FabricanteModel(
            nombre=fabricante.nombre,
            anio_fabricacion=fabricante.anio_fabricacion,
            pais=fabricante.pais,
            ciudad=fabricante.ciudad,
            direccion=fabricante.direccion,
            telefono=fabricante.telefono,
            correo=fabricante.correo,
            activo=fabricante.activo,
        )
        self._session.add(model)
        self._session.commit()
        self._session.refresh(model)
        return self._a_entidad(model)

    def actualizar(self, fabricante_id: int, datos: Fabricante) -> Fabricante:
        model = self._session.get(FabricanteModel, fabricante_id)
        if model is None:
            raise RecursoNoEncontrado(f"El fabricante {fabricante_id} no existe.")
        model.nombre = datos.nombre
        model.anio_fabricacion = datos.anio_fabricacion
        model.pais = datos.pais
        model.ciudad = datos.ciudad
        model.direccion = datos.direccion
        model.telefono = datos.telefono
        model.correo = datos.correo
        model.activo = datos.activo
        self._session.commit()
        self._session.refresh(model)
        return self._a_entidad(model)

    def eliminar(self, fabricante_id: int) -> None:
        model = self._session.get(FabricanteModel, fabricante_id)
        if model is None:
            raise RecursoNoEncontrado(f"El fabricante {fabricante_id} no existe.")
        self._session.delete(model)
        self._session.commit()
