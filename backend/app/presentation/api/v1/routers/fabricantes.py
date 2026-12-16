"""Router de gestión de fabricantes (maestro del Módulo Biomédico)."""
from fastapi import APIRouter, Depends, status

from app.application.dto.fabricantes import DatosFabricante
from app.application.use_cases.inventario.gestionar_fabricantes import (
    ActualizarFabricante,
    CrearFabricante,
    EliminarFabricante,
    ListarFabricantes,
)
from app.presentation.api.deps import FabricanteRepo, require_permiso
from app.presentation.schemas.fabricantes import (
    FabricanteCreate,
    FabricanteRead,
    FabricanteUpdate,
)

router = APIRouter(prefix="/fabricantes", tags=["Inventario · Fabricantes"])


def _dto(datos: FabricanteCreate) -> DatosFabricante:
    return DatosFabricante(
        nombre=datos.nombre,
        anio_fabricacion=datos.anio_fabricacion,
        pais=datos.pais,
        ciudad=datos.ciudad,
        direccion=datos.direccion,
        telefono=datos.telefono,
        correo=datos.correo,
        activo=datos.activo,
    )


@router.get(
    "",
    response_model=list[FabricanteRead],
    summary="Listar fabricantes",
    dependencies=[Depends(require_permiso("inventario:ver"))],
)
def listar_fabricantes(fabricantes: FabricanteRepo) -> list[FabricanteRead]:
    return [
        FabricanteRead.model_validate(f)
        for f in ListarFabricantes(fabricantes).ejecutar()
    ]


@router.post(
    "",
    response_model=FabricanteRead,
    status_code=status.HTTP_201_CREATED,
    summary="Crear fabricante",
    dependencies=[Depends(require_permiso("inventario:crear"))],
)
def crear_fabricante(
    datos: FabricanteCreate, fabricantes: FabricanteRepo
) -> FabricanteRead:
    creado = CrearFabricante(fabricantes).ejecutar(_dto(datos))
    return FabricanteRead.model_validate(creado)


@router.put(
    "/{fabricante_id}",
    response_model=FabricanteRead,
    summary="Editar fabricante",
    dependencies=[Depends(require_permiso("inventario:editar"))],
)
def actualizar_fabricante(
    fabricante_id: int, datos: FabricanteUpdate, fabricantes: FabricanteRepo
) -> FabricanteRead:
    actualizado = ActualizarFabricante(fabricantes).ejecutar(fabricante_id, _dto(datos))
    return FabricanteRead.model_validate(actualizado)


@router.delete(
    "/{fabricante_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Eliminar fabricante",
    dependencies=[Depends(require_permiso("inventario:eliminar"))],
)
def eliminar_fabricante(fabricante_id: int, fabricantes: FabricanteRepo) -> None:
    EliminarFabricante(fabricantes).ejecutar(fabricante_id)
