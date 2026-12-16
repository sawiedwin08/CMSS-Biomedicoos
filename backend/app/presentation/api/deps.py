"""Inyección de dependencias de la API (composición de la app).

Aquí se conectan (wiring) los puertos con sus implementaciones concretas,
respetando la inversión de dependencias.
"""
from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.application.interfaces.security import PasswordHasher, TokenService
from app.core.config import settings
from app.domain.entities.usuario import Usuario
from app.domain.exceptions import CredencialesInvalidas
from app.domain.repositories.activo_repository import ActivoRepository
from app.domain.repositories.equipo_repository import EquipoRepository
from app.domain.repositories.modulo_repository import ModuloRepository
from app.domain.repositories.permiso_repository import PermisoRepository
from app.domain.repositories.fabricante_repository import FabricanteRepository
from app.domain.repositories.proveedor_repository import ProveedorRepository
from app.domain.repositories.representante_repository import RepresentanteRepository
from app.domain.repositories.rol_repository import RolRepository
from app.domain.repositories.sede_repository import SedeRepository
from app.domain.repositories.servicio_repository import ServicioRepository
from app.domain.repositories.usuario_repository import UsuarioRepository
from app.infrastructure.db.session import get_db
from app.infrastructure.repositories.activo_repository_sqlalchemy import (
    ActivoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.documento_activo_repository_sqlalchemy import (
    DocumentoActivoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.cuenta_correo_repository_sqlalchemy import (
    CuentaCorreoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.enlace_internet_repository_sqlalchemy import (
    EnlaceInternetRepositorySQLAlchemy,
)
from app.infrastructure.repositories.mantenimiento_activo_repository_sqlalchemy import (
    MantenimientoActivoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.resumen_repository_sqlalchemy import (
    ResumenRepositorySQLAlchemy,
)
from app.infrastructure.repositories.ticket_repository_sqlalchemy import (
    TicketRepositorySQLAlchemy,
)
from app.infrastructure.repositories.movimiento_activo_repository_sqlalchemy import (
    MovimientoActivoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.equipo_repository_sqlalchemy import (
    EquipoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.modulo_repository_sqlalchemy import (
    ModuloRepositorySQLAlchemy,
)
from app.infrastructure.repositories.permiso_repository_sqlalchemy import (
    PermisoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.proveedor_repository_sqlalchemy import (
    ProveedorRepositorySQLAlchemy,
)
from app.infrastructure.repositories.notificacion_repository_sqlalchemy import (
    NotificacionRepositorySQLAlchemy,
)
from app.infrastructure.repositories.representante_repository_sqlalchemy import (
    RepresentanteRepositorySQLAlchemy,
)
from app.infrastructure.repositories.fabricante_repository_sqlalchemy import (
    FabricanteRepositorySQLAlchemy,
)
from app.infrastructure.repositories.rol_repository_sqlalchemy import (
    RolRepositorySQLAlchemy,
)
from app.infrastructure.repositories.sede_repository_sqlalchemy import (
    SedeRepositorySQLAlchemy,
)
from app.infrastructure.repositories.servicio_repository_sqlalchemy import (
    ServicioRepositorySQLAlchemy,
)
from app.infrastructure.repositories.usuario_repository_sqlalchemy import (
    UsuarioRepositorySQLAlchemy,
)
from app.infrastructure.repositories.documento_equipo_repository_sqlalchemy import (
    DocumentoEquipoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.movimiento_equipo_repository_sqlalchemy import (
    MovimientoEquipoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.orden_trabajo_repository_sqlalchemy import (
    OrdenTrabajoRepositorySQLAlchemy,
)
from app.infrastructure.repositories.checklist_equipo_repository_sqlalchemy import (
    ChecklistEquipoRepositorySQLAlchemy,
)
from app.infrastructure.services.security import BcryptPasswordHasher, JwtTokenService

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_PREFIX}/auth/login")

DbSession = Annotated[Session, Depends(get_db)]


# --- Repositorios (puertos -> implementaciones concretas) ---
def get_usuario_repository(db: DbSession) -> UsuarioRepository:
    return UsuarioRepositorySQLAlchemy(db)


def get_rol_repository(db: DbSession) -> RolRepository:
    return RolRepositorySQLAlchemy(db)


def get_permiso_repository(db: DbSession) -> PermisoRepository:
    return PermisoRepositorySQLAlchemy(db)


def get_sede_repository(db: DbSession) -> SedeRepository:
    return SedeRepositorySQLAlchemy(db)


def get_servicio_repository(db: DbSession) -> ServicioRepository:
    return ServicioRepositorySQLAlchemy(db)


def get_proveedor_repository(db: DbSession) -> ProveedorRepository:
    return ProveedorRepositorySQLAlchemy(db)


def get_representante_repository(db: DbSession) -> RepresentanteRepository:
    return RepresentanteRepositorySQLAlchemy(db)


def get_fabricante_repository(db: DbSession) -> FabricanteRepository:
    return FabricanteRepositorySQLAlchemy(db)


def get_notificacion_repository(db: DbSession) -> NotificacionRepositorySQLAlchemy:
    return NotificacionRepositorySQLAlchemy(db)


def get_equipo_repository(db: DbSession) -> EquipoRepository:
    return EquipoRepositorySQLAlchemy(db)


def get_activo_repository(db: DbSession) -> ActivoRepository:
    return ActivoRepositorySQLAlchemy(db)


def get_documento_activo_repository(db: DbSession) -> DocumentoActivoRepositorySQLAlchemy:
    return DocumentoActivoRepositorySQLAlchemy(db)


def get_movimiento_activo_repository(db: DbSession) -> MovimientoActivoRepositorySQLAlchemy:
    return MovimientoActivoRepositorySQLAlchemy(db)


def get_mantenimiento_activo_repository(db: DbSession) -> MantenimientoActivoRepositorySQLAlchemy:
    return MantenimientoActivoRepositorySQLAlchemy(db)


def get_enlace_repository(db: DbSession) -> EnlaceInternetRepositorySQLAlchemy:
    return EnlaceInternetRepositorySQLAlchemy(db)


def get_cuenta_correo_repository(db: DbSession) -> CuentaCorreoRepositorySQLAlchemy:
    return CuentaCorreoRepositorySQLAlchemy(db)


def get_ticket_repository(db: DbSession) -> TicketRepositorySQLAlchemy:
    return TicketRepositorySQLAlchemy(db)


def get_resumen_repository(db: DbSession) -> ResumenRepositorySQLAlchemy:
    return ResumenRepositorySQLAlchemy(db)


def get_modulo_repository(db: DbSession) -> ModuloRepository:
    return ModuloRepositorySQLAlchemy(db)


def get_documento_equipo_repository(db: DbSession) -> DocumentoEquipoRepositorySQLAlchemy:
    return DocumentoEquipoRepositorySQLAlchemy(db)


def get_movimiento_equipo_repository(db: DbSession) -> MovimientoEquipoRepositorySQLAlchemy:
    return MovimientoEquipoRepositorySQLAlchemy(db)


def get_orden_trabajo_repository(db: DbSession) -> OrdenTrabajoRepositorySQLAlchemy:
    return OrdenTrabajoRepositorySQLAlchemy(db)


def get_checklist_equipo_repository(db: DbSession) -> ChecklistEquipoRepositorySQLAlchemy:
    return ChecklistEquipoRepositorySQLAlchemy(db)


# --- Servicios de seguridad ---
def get_password_hasher() -> PasswordHasher:
    return BcryptPasswordHasher()


def get_token_service() -> TokenService:
    return JwtTokenService()


UsuarioRepo = Annotated[UsuarioRepository, Depends(get_usuario_repository)]
RolRepo = Annotated[RolRepository, Depends(get_rol_repository)]
PermisoRepo = Annotated[PermisoRepository, Depends(get_permiso_repository)]
SedeRepo = Annotated[SedeRepository, Depends(get_sede_repository)]
ServicioRepo = Annotated[ServicioRepository, Depends(get_servicio_repository)]
ProveedorRepo = Annotated[ProveedorRepository, Depends(get_proveedor_repository)]
RepresentanteRepo = Annotated[
    RepresentanteRepository, Depends(get_representante_repository)
]
FabricanteRepo = Annotated[
    FabricanteRepository, Depends(get_fabricante_repository)
]
NotificacionRepo = Annotated[
    NotificacionRepositorySQLAlchemy, Depends(get_notificacion_repository)
]
EquipoRepo = Annotated[EquipoRepository, Depends(get_equipo_repository)]
ActivoRepo = Annotated[ActivoRepository, Depends(get_activo_repository)]
DocumentoActivoRepo = Annotated[
    DocumentoActivoRepositorySQLAlchemy, Depends(get_documento_activo_repository)
]
MovimientoActivoRepo = Annotated[
    MovimientoActivoRepositorySQLAlchemy, Depends(get_movimiento_activo_repository)
]
MantenimientoActivoRepo = Annotated[
    MantenimientoActivoRepositorySQLAlchemy, Depends(get_mantenimiento_activo_repository)
]
EnlaceRepo = Annotated[
    EnlaceInternetRepositorySQLAlchemy, Depends(get_enlace_repository)
]
CuentaCorreoRepo = Annotated[
    CuentaCorreoRepositorySQLAlchemy, Depends(get_cuenta_correo_repository)
]
TicketRepo = Annotated[TicketRepositorySQLAlchemy, Depends(get_ticket_repository)]
ResumenRepo = Annotated[ResumenRepositorySQLAlchemy, Depends(get_resumen_repository)]
ModuloRepo = Annotated[ModuloRepository, Depends(get_modulo_repository)]
DocumentoEquipoRepo = Annotated[DocumentoEquipoRepositorySQLAlchemy, Depends(get_documento_equipo_repository)]
MovimientoEquipoRepo = Annotated[MovimientoEquipoRepositorySQLAlchemy, Depends(get_movimiento_equipo_repository)]
OrdenTrabajoRepo = Annotated[OrdenTrabajoRepositorySQLAlchemy, Depends(get_orden_trabajo_repository)]
ChecklistEquipoRepo = Annotated[ChecklistEquipoRepositorySQLAlchemy, Depends(get_checklist_equipo_repository)]
Hasher = Annotated[PasswordHasher, Depends(get_password_hasher)]
Tokens = Annotated[TokenService, Depends(get_token_service)]


# --- Usuario autenticado ---
def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    usuarios: UsuarioRepo,
    tokens: Tokens,
) -> Usuario:
    credenciales_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No autenticado.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = tokens.decodificar(token)
    except CredencialesInvalidas as exc:
        raise credenciales_error from exc

    sub = payload.get("sub")
    if sub is None:
        raise credenciales_error

    usuario = usuarios.obtener_por_id(int(sub))
    if usuario is None or not usuario.activo:
        raise credenciales_error
    return usuario


CurrentUser = Annotated[Usuario, Depends(get_current_user)]


def require_permiso(codigo: str) -> Callable[[Usuario], Usuario]:
    """Fábrica de dependencia: exige que el usuario tenga el permiso indicado (RF-029)."""

    def checker(usuario: CurrentUser) -> Usuario:
        if not usuario.tiene_permiso(codigo):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"No tiene el permiso requerido: '{codigo}'.",
            )
        return usuario

    return checker
