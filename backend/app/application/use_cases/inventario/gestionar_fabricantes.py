"""Casos de uso de gestión de fabricantes (maestro de equipos biomédicos)."""
from app.application.dto.fabricantes import DatosFabricante
from app.domain.entities.fabricante import Fabricante
from app.domain.exceptions import NombreDuplicado, RecursoNoEncontrado
from app.domain.repositories.fabricante_repository import FabricanteRepository


def _a_entidad(datos: DatosFabricante) -> Fabricante:
    return Fabricante(
        nombre=datos.nombre.strip(),
        anio_fabricacion=datos.anio_fabricacion,
        pais=datos.pais,
        ciudad=datos.ciudad,
        direccion=datos.direccion,
        telefono=datos.telefono,
        correo=datos.correo,
        activo=datos.activo,
    )


class ListarFabricantes:
    def __init__(self, fabricantes: FabricanteRepository) -> None:
        self._fabricantes = fabricantes

    def ejecutar(self) -> list[Fabricante]:
        return self._fabricantes.listar()


class CrearFabricante:
    def __init__(self, fabricantes: FabricanteRepository) -> None:
        self._fabricantes = fabricantes

    def ejecutar(self, datos: DatosFabricante) -> Fabricante:
        nombre = datos.nombre.strip()
        if self._fabricantes.existe_nombre(nombre):
            raise NombreDuplicado(f"Ya existe un fabricante llamado '{nombre}'.")
        return self._fabricantes.crear(_a_entidad(datos))


class ActualizarFabricante:
    def __init__(self, fabricantes: FabricanteRepository) -> None:
        self._fabricantes = fabricantes

    def ejecutar(self, fabricante_id: int, datos: DatosFabricante) -> Fabricante:
        if self._fabricantes.obtener_por_id(fabricante_id) is None:
            raise RecursoNoEncontrado(f"El fabricante {fabricante_id} no existe.")
        nombre = datos.nombre.strip()
        if self._fabricantes.existe_nombre(nombre, excluir_id=fabricante_id):
            raise NombreDuplicado(f"Ya existe un fabricante llamado '{nombre}'.")
        return self._fabricantes.actualizar(fabricante_id, _a_entidad(datos))


class EliminarFabricante:
    def __init__(self, fabricantes: FabricanteRepository) -> None:
        self._fabricantes = fabricantes

    def ejecutar(self, fabricante_id: int) -> None:
        if self._fabricantes.obtener_por_id(fabricante_id) is None:
            raise RecursoNoEncontrado(f"El fabricante {fabricante_id} no existe.")
        # Los equipos guardan una copia de los datos, así que eliminar un
        # fabricante no afecta a los equipos ya registrados.
        self._fabricantes.eliminar(fabricante_id)
