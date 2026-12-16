import { Pencil, Trash2 } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'

import {
  CLASES_BIOMEDICAS,
  CLASES_USO,
  type Equipo,
  ESTADOS,
  FUENTES_ALIMENTACION,
  MANUALES_OPCIONES,
  MODOS_ADQUISICION,
  PLANOS_OPCIONES,
  PROPIEDADES,
  RIESGOS,
  TECNOLOGIAS,
} from '../../entities/equipo'
import type { Fabricante } from '../../entities/fabricante'
import type { Representante } from '../../entities/representante'
import type { Sede } from '../../entities/sede'
import type { Servicio } from '../../entities/servicio'
import { useAuth } from '../../shared/auth/AuthContext'
import DataTable, { type Columna } from '../../shared/ui/DataTable'
import { cerrarAlClicFuera } from '../../shared/ui/overlay'
import { MultiSelect } from '../../shared/ui/MultiSelect'
import {
  actualizarEquipo,
  crearEquipo,
  verificarSerial,
  verificarNumeroActivo,
  type CategoriaPlantillaTexto,
  crearPlantillaTexto,
  type DatosEquipo,
  descargarPlantilla,
  eliminarEquipo,
  eliminarFotoEquipo,
  eliminarPlantillaTexto,
  exportarEquiposExcel,
  type FiltroEquipos,
  importarEquipos,
  listarEquipos,
  listarPlantillasTexto,
  obtenerFotoUrl,
  type PlantillaTexto,
  type ResultadoImportacion,
  subirFotoEquipo,
} from './equiposApi'
import { listarRepresentantes } from './representantesApi'
import { listarFabricantes } from './fabricantesApi'
import { listarSedes } from './sedesApi'
import { listarServicios } from './serviciosApi'

function detalleError(err: unknown, porDefecto: string): string {
  return (
    (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
    porDefecto
  )
}

export function InventarioPage() {
  const { puede } = useAuth()
  const puedeCrear = puede('inventario:crear')
  const puedeEditar = puede('inventario:editar')
  const puedeEliminar = puede('inventario:eliminar')

  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [sedes, setSedes] = useState<Sede[]>([])
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [representantes, setRepresentantes] = useState<Representante[]>([])
  const [fabricantes, setFabricantes] = useState<Fabricante[]>([])
  const [filtros, setFiltros] = useState<FiltroEquipos>({})
  const [texto, setTexto] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [editando, setEditando] = useState<Equipo | 'nuevo' | null>(null)
  const [importar, setImportar] = useState(false)

  async function cargarEquipos(f: FiltroEquipos = filtros) {
    setEquipos(await listarEquipos(f))
  }

  useEffect(() => {
    ;(async () => {
      try {
        const [eq, sd, sv, rp, fb] = await Promise.all([
          listarEquipos(),
          listarSedes(),
          listarServicios(),
          listarRepresentantes(),
          listarFabricantes(),
        ])
        setEquipos(eq)
        setSedes(sd)
        setServicios(sv)
        setRepresentantes(rp)
        setFabricantes(fb)
      } catch (err) {
        setError(detalleError(err, 'No se pudo cargar el inventario.'))
      } finally {
        setCargando(false)
      }
    })()
  }, [])

  function aplicar(cambio: Partial<FiltroEquipos>) {
    const nuevos = { ...filtros, ...cambio }
    setFiltros(nuevos)
    cargarEquipos(nuevos).catch((err) =>
      setError(detalleError(err, 'Error al filtrar.')),
    )
  }

  function buscarTexto(e: FormEvent) {
    e.preventDefault()
    aplicar({ texto: texto.trim() || undefined })
  }

  // Exporta a Excel exactamente lo que está cargado (ya respeta los filtros activos:
  // texto, sede, servicio, estado y propiedad). Sin filtros → todo el inventario.
  function descargarInventario() {
    if (equipos.length === 0) return
    const encabezados = COLUMNAS_FICHA.map(([h]) => h)
    const filas = equipos.map((e) => COLUMNAS_FICHA.map(([, extraer]) => extraer(e)))
    const fecha = new Date().toISOString().slice(0, 10)
    exportarEquiposExcel({
      encabezados,
      filas,
      titulo: 'Inventario',
      nombre_archivo: `inventario_${fecha}.xlsx`,
    }).catch((err) => setError(detalleError(err, 'No se pudo descargar el inventario.')))
  }

  async function borrar(eq: Equipo) {
    if (!window.confirm(`¿Eliminar el equipo "${eq.nombre}" (${eq.codigo_interno})?`))
      return
    setError(null)
    setMensaje(null)
    try {
      await eliminarEquipo(eq.id)
      await cargarEquipos()
      setMensaje('Equipo eliminado.')
    } catch (err) {
      setError(detalleError(err, 'No se pudo eliminar el equipo.'))
    }
  }

  if (cargando) return <div className="muted">Cargando inventario…</div>

  const columnas: Columna<Equipo>[] = [
    {
      id: 'codigo_activo',
      header: 'Código / Activo',
      accessorFn: (e) => `${e.codigo_interno} ${e.numero_activo ?? ''}`,
      size: 130,
      meta: { mono: true },
      cell: ({ row }) => {
        const e = row.original
        return (
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ fontWeight: 600 }}>{e.codigo_interno}</div>
            <div className="muted small">{e.numero_activo || '—'}</div>
          </div>
        )
      },
    },
    {
      id: 'nombre',
      header: 'Nombre',
      accessorFn: (e) => e.nombre,
      size: 240,
      meta: { truncate: true },
    },
    {
      id: 'marca',
      header: 'Marca',
      accessorFn: (e) => e.marca || '—',
      size: 130,
      meta: { truncate: true },
    },
    {
      id: 'modelo',
      header: 'Modelo',
      accessorFn: (e) => e.modelo || '—',
      size: 130,
      meta: { truncate: true },
    },
    {
      id: 'serie',
      header: 'Serie',
      accessorFn: (e) => e.serial_fabricante,
      size: 150,
      meta: { mono: true, truncate: true },
    },
    {
      id: 'ubicacion',
      header: 'Ubicación',
      accessorFn: (e) => e.servicio_nombre || e.piso || '—',
      size: 170,
      meta: { truncate: true },
      cell: ({ row }) => {
        const e = row.original
        const servicio = e.servicio_nombre || ''
        const piso = e.piso ? `Piso ${e.piso}` : ''
        if (!servicio && !piso) return '—'
        return (
          <div style={{ lineHeight: 1.2 }}>
            <div>{servicio || '—'}</div>
            {piso && <div className="muted small">{piso}</div>}
          </div>
        )
      },
    },
    {
      id: 'invima',
      header: 'INVIMA',
      accessorFn: (e) => e.registro_invima || '—',
      size: 140,
      meta: { mono: true, truncate: true },
    },
    {
      id: 'riesgo',
      header: 'Clasificación',
      accessorFn: (e) => e.clasificacion_riesgo || '—',
      size: 110,
      meta: { align: 'center' },
    },
    {
      id: 'acciones',
      header: '',
      enableSorting: false,
      size: 90,
      meta: { align: 'right', stickyRight: true },
      cell: ({ row }) => {
        const e = row.original
        return (
          <>
            {puedeEditar && (
              <button
                className="icon-btn"
                title="Editar"
                onClick={() => {
                  setError(null)
                  setMensaje(null)
                  setEditando(e)
                }}
              >
                <Pencil size={16} />
              </button>
            )}
            {puedeEliminar && (
              <button className="icon-btn" title="Eliminar" onClick={() => borrar(e)}>
                <Trash2 size={16} />
              </button>
            )}
          </>
        )
      },
    },
  ]

  return (
    <div className="stack">
      <div className="card">
        <div className="detail-head">
          <h2>Inventario de equipos biomédicos</h2>
          <div className="acciones-head">
            <button
              className="btn-ghost"
              onClick={descargarInventario}
              disabled={equipos.length === 0}
              title="Descargar a Excel el inventario según los filtros aplicados"
            >
              ⬇ Descargar Excel
            </button>
            {puedeCrear && (
              <>
                <button className="btn-ghost" onClick={() => setImportar(true)}>
                  Importar Excel
                </button>
                {sedes.length > 0 && (
                  <button className="btn-primary" onClick={() => setEditando('nuevo')}>
                    + Registrar equipo
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <form className="filtros" onSubmit={buscarTexto}>
          <input
            className="filtro-texto"
            placeholder="Buscar por nombre, código, serial, marca o activo…"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <select
            value={filtros.sede_id ?? ''}
            onChange={(e) =>
              aplicar({
                sede_id: e.target.value ? Number(e.target.value) : undefined,
                servicio_id: undefined,
              })
            }
          >
            <option value="">Todas las sedes</option>
            {sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
          <select
            value={filtros.servicio_id ?? ''}
            onChange={(e) =>
              aplicar({ servicio_id: e.target.value ? Number(e.target.value) : undefined })
            }
          >
            <option value="">Todos los servicios</option>
            {servicios
              .filter((s) => (filtros.sede_id ? s.sede_id === filtros.sede_id : true))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
          </select>
          <select
            value={filtros.estado ?? ''}
            onChange={(e) => aplicar({ estado: (e.target.value || undefined) as never })}
          >
            <option value="">Todos los estados</option>
            {ESTADOS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            value={filtros.propiedad ?? ''}
            onChange={(e) => aplicar({ propiedad: (e.target.value || undefined) as never })}
          >
            <option value="">Toda propiedad</option>
            {PROPIEDADES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <button className="btn-ghost" type="submit">
            Buscar
          </button>
        </form>

        {mensaje && <div className="alert-ok">{mensaje}</div>}
        {error && <div className="alert-error">{error}</div>}
        {puedeCrear && sedes.length === 0 && (
          <div className="aviso" style={{ marginTop: 12 }}>
            Registra una <strong>sede</strong> antes de crear equipos.
          </div>
        )}

        <DataTable
          columns={columnas}
          data={equipos}
          enableSearch={false}
          initialPageSize={50}
          initialDense
        />
      </div>

      {editando && (
        <div className="modal-overlay" onMouseDown={cerrarAlClicFuera(() => setEditando(null))}>
          <div className="modal card modal-ancho" onClick={(e) => e.stopPropagation()}>
            <EquipoForm
              inicial={editando === 'nuevo' ? undefined : editando}
              sedes={sedes}
              servicios={servicios}
              representantes={representantes}
              fabricantes={fabricantes}
              onGuardar={(datos) =>
                editando === 'nuevo'
                  ? crearEquipo(datos)
                  : actualizarEquipo(editando.id, datos)
              }
              onFinalizado={async (msg) => {
                setMensaje(msg)
                setEditando(null)
                await cargarEquipos()
              }}
              onError={setError}
              onCancelar={() => setEditando(null)}
            />
          </div>
        </div>
      )}

      {importar && (
        <ImportarModal
          onCerrar={() => setImportar(false)}
          onImportado={async (r) => {
            await cargarEquipos()
            if (r.creados > 0) setMensaje(`${r.creados} equipo(s) importado(s).`)
          }}
        />
      )}
    </div>
  )
}

function ImportarModal({
  onCerrar,
  onImportado,
}: {
  onCerrar: () => void
  onImportado: (r: ResultadoImportacion) => void | Promise<void>
}) {
  const [archivo, setArchivo] = useState<File | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function importar() {
    if (!archivo) return
    setSubiendo(true)
    setError(null)
    try {
      const r = await importarEquipos(archivo)
      setResultado(r)
      await onImportado(r)
    } catch (err) {
      setError(detalleError(err, 'No se pudo importar el archivo.'))
    } finally {
      setSubiendo(false)
    }
  }

  return (
    <div className="modal-overlay" onMouseDown={cerrarAlClicFuera(onCerrar)}>
      <div className="modal card" onClick={(e) => e.stopPropagation()}>
        <h3>Importar equipos desde Excel</h3>
        <p className="muted small">
          Descarga la plantilla, complétala y súbela. En los campos de selección
          múltiple separa los valores con punto y coma (;). Las filas con error se
          reportan y no detienen a las demás.
        </p>

        <button
          type="button"
          className="btn-ghost"
          onClick={() =>
            descargarPlantilla().catch(() => setError('No se pudo descargar la plantilla.'))
          }
        >
          ⬇ Descargar plantilla
        </button>

        <input
          type="file"
          accept=".xlsx"
          onChange={(e) => {
            setArchivo(e.target.files?.[0] ?? null)
            setResultado(null)
          }}
        />

        {error && <div className="alert-error">{error}</div>}

        {resultado && (
          <div className={resultado.errores.length ? 'alert-error' : 'alert-ok'}>
            Procesadas: {resultado.total} · Creadas: {resultado.creados} · Con error:{' '}
            {resultado.errores.length}
          </div>
        )}
        {resultado && resultado.errores.length > 0 && (
          <div className="tabla-wrap" style={{ maxHeight: 200, overflowY: 'auto' }}>
            <table className="tabla">
              <thead>
                <tr>
                  <th>Fila</th>
                  <th>Error</th>
                </tr>
              </thead>
              <tbody>
                {resultado.errores.map((e) => (
                  <tr key={e.fila}>
                    <td>{e.fila}</td>
                    <td>{e.mensaje}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onCerrar}>
            Cerrar
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!archivo || subiendo}
            onClick={importar}
          >
            {subiendo ? 'Importando…' : 'Importar'}
          </button>
        </div>
      </div>
    </div>
  )
}

function estadoInicial(inicial?: Equipo): DatosEquipo {
  return {
    codigo_interno: inicial?.codigo_interno ?? '',
    serial_fabricante: inicial?.serial_fabricante ?? '',
    nombre: inicial?.nombre ?? '',
    estado: inicial?.estado ?? 'operativo',
    marca: inicial?.marca ?? null,
    modelo: inicial?.modelo ?? null,
    numero_activo: inicial?.numero_activo ?? null,
    sede_id: inicial?.sede_id ?? null,
    servicio_id: inicial?.servicio_id ?? null,
    piso: inicial?.piso ?? null,
    clase_biomedica: inicial?.clase_biomedica ?? null,
    clase_uso: inicial?.clase_uso ?? null,
    clasificacion_riesgo: inicial?.clasificacion_riesgo ?? null,
    tecnologia_predominante: inicial?.tecnologia_predominante ?? null,
    fabricante: inicial?.fabricante ?? null,
    anio_fabricacion: inicial?.anio_fabricacion ?? null,
    pais_fabricante: inicial?.pais_fabricante ?? null,
    ciudad_fabricante: inicial?.ciudad_fabricante ?? null,
    direccion_fabricante: inicial?.direccion_fabricante ?? null,
    telefono_fabricante: inicial?.telefono_fabricante ?? null,
    correo_fabricante: inicial?.correo_fabricante ?? null,
    representante: inicial?.representante ?? null,
    pais_representante: inicial?.pais_representante ?? null,
    ciudad_representante: inicial?.ciudad_representante ?? null,
    direccion_representante: inicial?.direccion_representante ?? null,
    telefono_representante: inicial?.telefono_representante ?? null,
    correo_representante: inicial?.correo_representante ?? null,
    voltaje_operacion: inicial?.voltaje_operacion ?? null,
    voltaje_maximo: inicial?.voltaje_maximo ?? null,
    corriente_maxima: inicial?.corriente_maxima ?? null,
    corriente_minima: inicial?.corriente_minima ?? null,
    potencia_consumida: inicial?.potencia_consumida ?? null,
    frecuencia: inicial?.frecuencia ?? null,
    presion: inicial?.presion ?? null,
    velocidad: inicial?.velocidad ?? null,
    temperatura: inicial?.temperatura ?? null,
    peso: inicial?.peso ?? null,
    capacidad: inicial?.capacidad ?? null,
    fuentes_alimentacion: inicial?.fuentes_alimentacion ?? [],
    manuales: inicial?.manuales ?? [],
    planos: inicial?.planos ?? [],
    recomendaciones_fabricante: inicial?.recomendaciones_fabricante ?? [],
    modo_adquisicion: inicial?.modo_adquisicion ?? null,
    propiedad: inicial?.propiedad ?? null,
    proveedor_id: inicial?.proveedor_id ?? null,
    fecha_adquisicion: inicial?.fecha_adquisicion ?? null,
    costo_adquisicion:
      inicial?.costo_adquisicion != null ? String(inicial.costo_adquisicion) : null,
    orden_compra: inicial?.orden_compra ?? null,
    fecha_inicial_garantia: inicial?.fecha_inicial_garantia ?? null,
    fecha_final_garantia: inicial?.fecha_final_garantia ?? null,
    fecha_instalacion: inicial?.fecha_instalacion ?? null,
    fecha_funcionamiento: inicial?.fecha_funcionamiento ?? null,
    registro_invima: inicial?.registro_invima ?? null,
    fecha_vencimiento_invima: inicial?.fecha_vencimiento_invima ?? null,
    periodicidad_mantenimiento: inicial?.periodicidad_mantenimiento ?? null,
    periodicidad_calibracion: inicial?.periodicidad_calibracion ?? null,
    fecha_ultimo_mantenimiento: inicial?.fecha_ultimo_mantenimiento ?? null,
    calibracion_si: inicial?.calibracion_si ?? false,
    calibracion_no: inicial?.calibracion_no ?? false,
    equipo_movil: inicial?.equipo_movil ?? false,
    equipo_fijo: inicial?.equipo_fijo ?? false,
    accesorios: inicial?.accesorios ?? null,
    descripcion_funcional: inicial?.descripcion_funcional ?? null,
  }
}

// --- Exportación completa (ficha) del inventario ---
const sv = (v: unknown): string => (v == null ? '' : String(v))
const etiqEstado = (v: string | null) => ESTADOS.find((x) => x.value === v)?.label ?? sv(v)
const etiqPropiedad = (v: string | null) => PROPIEDADES.find((x) => x.value === v)?.label ?? sv(v)

// [encabezado, cómo extraer el valor del equipo]. Un solo lugar define el orden.
const COLUMNAS_FICHA: [string, (e: Equipo) => string][] = [
  ['Código interno', (e) => sv(e.codigo_interno)],
  ['N° activo (placa)', (e) => sv(e.numero_activo)],
  ['Nombre', (e) => sv(e.nombre)],
  ['Serial', (e) => sv(e.serial_fabricante)],
  ['Marca', (e) => sv(e.marca)],
  ['Modelo', (e) => sv(e.modelo)],
  ['Estado', (e) => etiqEstado(e.estado)],
  ['Sede', (e) => sv(e.sede_nombre)],
  ['Servicio', (e) => sv(e.servicio_nombre)],
  ['Piso / ubicación', (e) => sv(e.piso)],
  ['Clase biomédica', (e) => sv(e.clase_biomedica)],
  ['Clase de uso', (e) => sv(e.clase_uso)],
  ['Clasificación por riesgo', (e) => sv(e.clasificacion_riesgo)],
  ['Tecnología predominante', (e) => sv(e.tecnologia_predominante)],
  ['Fabricante', (e) => sv(e.fabricante)],
  ['Año de fabricación', (e) => sv(e.anio_fabricacion)],
  ['País fabricante', (e) => sv(e.pais_fabricante)],
  ['Representante', (e) => sv(e.representante)],
  ['Propiedad', (e) => etiqPropiedad(e.propiedad)],
  ['Modo de adquisición', (e) => sv(e.modo_adquisicion)],
  ['Proveedor', (e) => sv(e.proveedor_nombre)],
  ['Fecha de adquisición', (e) => sv(e.fecha_adquisicion)],
  ['Orden de compra', (e) => sv(e.orden_compra)],
  ['Registro INVIMA', (e) => sv(e.registro_invima)],
  ['Vencimiento INVIMA', (e) => sv(e.fecha_vencimiento_invima)],
  ['Inicio garantía', (e) => sv(e.fecha_inicial_garantia)],
  ['Fin garantía', (e) => sv(e.fecha_final_garantia)],
  ['Fecha de instalación', (e) => sv(e.fecha_instalacion)],
  ['Fecha de funcionamiento', (e) => sv(e.fecha_funcionamiento)],
  ['Periodicidad mantenimiento', (e) => sv(e.periodicidad_mantenimiento)],
  ['Periodicidad calibración', (e) => sv(e.periodicidad_calibracion)],
  ['Último mantenimiento', (e) => sv(e.ultimo_mantenimiento_efectivo)],
  ['Requiere calibración', (e) => (e.calibracion_si ? 'Sí' : e.calibracion_no ? 'No' : '')],
  ['Movilidad', (e) => (e.equipo_movil ? 'Móvil' : e.equipo_fijo ? 'Fijo' : '')],
  ['Accesorios', (e) => sv(e.accesorios)],
  ['Descripción funcional', (e) => sv(e.descripcion_funcional)],
  ['Recomendaciones del fabricante', (e) => (e.recomendaciones_fabricante ?? []).join(' | ')],
]

// Campos de texto simple por sección (clave -> etiqueta).
const CAMPOS_FABRICANTE: [keyof DatosEquipo, string][] = [
  ['fabricante', 'Fabricante'],
  ['pais_fabricante', 'País'],
  ['ciudad_fabricante', 'Ciudad'],
  ['direccion_fabricante', 'Dirección'],
  ['telefono_fabricante', 'Teléfono'],
  ['correo_fabricante', 'Correo'],
]
const CAMPOS_REPRESENTANTE: [keyof DatosEquipo, string][] = [
  ['representante', 'Representante'],
  ['pais_representante', 'País'],
  ['ciudad_representante', 'Ciudad'],
  ['direccion_representante', 'Dirección'],
  ['telefono_representante', 'Teléfono'],
  ['correo_representante', 'Correo'],
]
const CAMPOS_TECNICOS: [keyof DatosEquipo, string][] = [
  ['voltaje_operacion', 'Voltaje de operación'],
  ['voltaje_maximo', 'Voltaje máximo'],
  ['corriente_maxima', 'Corriente máxima'],
  ['corriente_minima', 'Corriente mínima'],
  ['potencia_consumida', 'Potencia consumida'],
  ['frecuencia', 'Frecuencia'],
  ['presion', 'Presión'],
  ['velocidad', 'Velocidad'],
  ['temperatura', 'Temperatura'],
  ['peso', 'Peso'],
  ['capacidad', 'Capacidad'],
]

/** Barra reutilizable para cargar/guardar plantillas de texto en un campo del equipo. */
function SelectorPlantillaTexto({
  categoria,
  contenido,
  onCargar,
}: {
  categoria: CategoriaPlantillaTexto
  contenido: string
  onCargar: (contenido: string) => void
}) {
  const { puede } = useAuth()
  const puedeGuardar = puede('inventario:crear')
  const puedeBorrar = puede('inventario:editar')
  const [plantillas, setPlantillas] = useState<PlantillaTexto[]>([])
  const [sel, setSel] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    listarPlantillasTexto(categoria)
      .then(setPlantillas)
      .catch(() => {
        /* sin plantillas o sin permiso */
      })
  }, [categoria])

  function aviso(texto: string, ms = 3000) {
    setMsg(texto)
    setTimeout(() => setMsg(null), ms)
  }

  function cargar() {
    const p = plantillas.find((x) => x.id === Number(sel))
    if (!p) return
    onCargar(p.contenido)
    aviso(`Plantilla "${p.nombre}" cargada.`)
  }

  async function guardar() {
    if (!contenido.trim()) {
      aviso('Escribe contenido antes de guardar la plantilla.')
      return
    }
    const nombre = window.prompt('Nombre de la plantilla:')
    if (!nombre || !nombre.trim()) return
    try {
      const nueva = await crearPlantillaTexto(categoria, nombre.trim(), contenido)
      setPlantillas((prev) =>
        [...prev, nueva].sort((a, b) => a.nombre.localeCompare(b.nombre)),
      )
      setSel(String(nueva.id))
      aviso(`Plantilla "${nueva.nombre}" guardada.`)
    } catch (err: any) {
      aviso(err?.response?.data?.detail || 'No se pudo guardar la plantilla.', 4000)
    }
  }

  async function borrar() {
    const p = plantillas.find((x) => x.id === Number(sel))
    if (!p) return
    if (!window.confirm(`¿Eliminar la plantilla "${p.nombre}"?`)) return
    try {
      await eliminarPlantillaTexto(p.id)
      setPlantillas((prev) => prev.filter((x) => x.id !== p.id))
      setSel('')
      aviso('Plantilla eliminada.')
    } catch {
      aviso('No se pudo eliminar la plantilla.', 4000)
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        gap: 6,
        alignItems: 'center',
        flexWrap: 'wrap',
        marginBottom: 6,
      }}
    >
      <select
        value={sel}
        onChange={(e) => setSel(e.target.value)}
        style={{ flex: 1, minWidth: 160 }}
      >
        <option value="">
          {plantillas.length ? 'Plantilla guardada…' : 'Sin plantillas guardadas'}
        </option>
        {plantillas.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nombre}
          </option>
        ))}
      </select>
      <button type="button" className="btn btn-ghost" onClick={cargar} disabled={!sel}>
        Cargar
      </button>
      {puedeGuardar && (
        <button type="button" className="btn btn-ghost" onClick={guardar}>
          Guardar como plantilla
        </button>
      )}
      {puedeBorrar && sel && (
        <button type="button" className="btn btn-ghost" onClick={borrar} title="Eliminar plantilla">
          🗑
        </button>
      )}
      {msg && <span className="muted small">{msg}</span>}
    </div>
  )
}

function EquipoForm({
  inicial,
  sedes,
  servicios,
  representantes,
  fabricantes,
  onGuardar,
  onFinalizado,
  onError,
  onCancelar,
}: {
  inicial?: Equipo
  sedes: Sede[]
  servicios: Servicio[]
  representantes: Representante[]
  fabricantes: Fabricante[]
  onGuardar: (datos: DatosEquipo) => Promise<Equipo>
  onFinalizado: (mensaje: string) => Promise<void> | void
  onError: (msg: string) => void
  onCancelar: () => void
}) {
  const [f, setF] = useState<DatosEquipo>(() => estadoInicial(inicial))
  const [guardando, setGuardando] = useState(false)
  const [errorSerial, setErrorSerial] = useState<string | null>(null)
  const [errorNumeroActivo, setErrorNumeroActivo] = useState<string | null>(null)
  const [fotoFile, setFotoFile] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [fotoQuitar, setFotoQuitar] = useState(false)

  // Carga la foto existente (si la hay) para previsualizarla al editar.
  useEffect(() => {
    if (inicial?.id && inicial.foto_mime) {
      obtenerFotoUrl(inicial.id).then((url) => {
        if (url) setFotoPreview(url)
      })
    }
  }, [inicial])

  function elegirFoto(file: File | null) {
    setFotoFile(file)
    setFotoQuitar(false)
    setFotoPreview(file ? URL.createObjectURL(file) : null)
  }

  function quitarFoto() {
    setFotoFile(null)
    setFotoPreview(null)
    setFotoQuitar(true)
  }

  function set<K extends keyof DatosEquipo>(campo: K, valor: DatosEquipo[K]) {
    setF((prev) => ({ ...prev, [campo]: valor }))
  }

  // Valida el serial contra la base al salir del campo (feedback inmediato).
  async function validarSerialEnVivo() {
    const serial = f.serial_fabricante.trim()
    if (!serial) {
      setErrorSerial(null)
      return
    }
    // Al editar, si el serial no cambió respecto al original, no hay nada que validar.
    if (inicial && serial === inicial.serial_fabricante) {
      setErrorSerial(null)
      return
    }
    try {
      const existe = await verificarSerial(serial, inicial?.id)
      setErrorSerial(existe ? 'Este serial ya existe.' : null)
    } catch {
      // Silencioso: la validación definitiva ocurre al guardar.
    }
  }

  // Valida el N° de activo (placa) contra la base al salir del campo.
  async function validarNumeroActivoEnVivo() {
    const numero = (f.numero_activo ?? '').trim()
    if (!numero) {
      setErrorNumeroActivo(null)
      return
    }
    if (inicial && numero === (inicial.numero_activo ?? '')) {
      setErrorNumeroActivo(null)
      return
    }
    try {
      const existe = await verificarNumeroActivo(numero, inicial?.id)
      setErrorNumeroActivo(existe ? 'Este N° de activo ya existe.' : null)
    } catch {
      // Silencioso: la validación definitiva ocurre al guardar.
    }
  }

  // Solo servicios activos; se conserva el ya seleccionado aunque esté inactivo
  // (para no romper la edición de equipos asignados antes de desactivar el servicio).
  const serviciosDeSede = servicios.filter(
    (s) => s.sede_id === f.sede_id && (s.activo || s.id === f.servicio_id),
  )
  const txt = (v: string | null) => v ?? ''

  // Campo de texto enlazado a una clave string|null del formulario.
  // Se llama como función (no como <Componente/>) para no remontar el input.
  // Detecta por el nombre: 'telefono*' acepta solo números; 'correo*' valida email.
  const campoTexto = (campo: keyof DatosEquipo, label: string) => {
    const esTelefono = String(campo).includes('telefono')
    const esCorreo = String(campo).includes('correo')
    return (
      <label className="field" key={campo}>
        <span>{label}</span>
        <input
          type={esCorreo ? 'email' : 'text'}
          inputMode={esTelefono ? 'numeric' : undefined}
          value={txt(f[campo] as string | null)}
          onChange={(e) => {
            const v = esTelefono ? e.target.value.replace(/\D/g, '') : e.target.value
            set(campo, (v || null) as never)
          }}
        />
      </label>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    setErrorSerial(null)
    setErrorNumeroActivo(null)
    try {
      const guardado = await onGuardar({
        ...f,
        codigo_interno: f.codigo_interno.trim(),
        serial_fabricante: f.serial_fabricante.trim(),
        nombre: f.nombre.trim(),
        recomendaciones_fabricante: f.recomendaciones_fabricante
          .map((r) => r.trim())
          .filter(Boolean),
      })
      // Segundo paso: gestionar la foto ya con el id del equipo.
      if (fotoFile) {
        await subirFotoEquipo(guardado.id, fotoFile)
      } else if (fotoQuitar && inicial?.foto_mime) {
        await eliminarFotoEquipo(guardado.id)
      }
      await onFinalizado(inicial ? 'Equipo actualizado.' : 'Equipo registrado.')
    } catch (err) {
      const detalle = detalleError(err, 'No se pudo guardar el equipo.')
      // Errores de duplicado → se muestran en rojo junto al campo correspondiente.
      if (/serial/i.test(detalle)) {
        setErrorSerial(detalle)
      } else if (/activo/i.test(detalle)) {
        setErrorNumeroActivo(detalle)
      } else {
        onError(detalle)
      }
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <h3>{inicial ? 'Editar equipo' : 'Registrar equipo'}</h3>

      <h4 className="grupo-tit">Identificación</h4>
      <div className="form-grid">
        <label className="field">
          <span>Código interno {inicial ? '*' : ''}</span>
          <input
            value={f.codigo_interno ?? ''}
            onChange={(e) => set('codigo_interno', e.target.value)}
            required={Boolean(inicial)}
            placeholder={inicial ? '' : 'Automático (EQ-0001) si lo dejas vacío'}
          />
        </label>
        <label className="field">
          <span>Serial del fabricante *</span>
          <input
            className={errorSerial ? 'input-error' : undefined}
            aria-invalid={errorSerial ? true : undefined}
            value={f.serial_fabricante}
            onChange={(e) => {
              set('serial_fabricante', e.target.value)
              if (errorSerial) setErrorSerial(null)
            }}
            onBlur={validarSerialEnVivo}
            required
          />
          {errorSerial && <span className="field-error">{errorSerial}</span>}
        </label>
        <label className="field">
          <span>Nombre *</span>
          <input
            value={f.nombre}
            onChange={(e) => set('nombre', e.target.value)}
            required
            minLength={2}
          />
        </label>
        {campoTexto('marca', 'Marca')}
        {campoTexto('modelo', 'Modelo')}
        <label className="field">
          <span>N° de activo (placa)</span>
          <input
            className={errorNumeroActivo ? 'input-error' : undefined}
            aria-invalid={errorNumeroActivo ? true : undefined}
            value={txt(f.numero_activo)}
            onChange={(e) => {
              set('numero_activo', (e.target.value || null) as never)
              if (errorNumeroActivo) setErrorNumeroActivo(null)
            }}
            onBlur={validarNumeroActivoEnVivo}
          />
          {errorNumeroActivo && <span className="field-error">{errorNumeroActivo}</span>}
        </label>
        <label className="field">
          <span>Estado</span>
          <select value={f.estado} onChange={(e) => set('estado', e.target.value as never)}>
            {ESTADOS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="foto-field">
        <div className="foto-preview">
          {fotoPreview ? (
            <img src={fotoPreview} alt="Foto del equipo" />
          ) : (
            <span className="muted small">Sin foto</span>
          )}
        </div>
        <div className="foto-acciones">
          <span className="field-label">Foto del equipo</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => elegirFoto(e.target.files?.[0] ?? null)}
          />
          {fotoPreview && (
            <button type="button" className="btn-ghost" onClick={quitarFoto}>
              Quitar foto
            </button>
          )}
          <span className="muted small">JPG, PNG o WEBP · máx. 5 MB</span>
        </div>
      </div>

      <h4 className="grupo-tit">Ubicación</h4>
      <div className="form-grid">
        <label className="field">
          <span>Sede</span>
          <select
            value={f.sede_id ?? ''}
            onChange={(e) => {
              const sede = e.target.value ? Number(e.target.value) : null
              setF((prev) => ({ ...prev, sede_id: sede, servicio_id: null }))
            }}
          >
            <option value="">—</option>
            {sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Servicio</span>
          <select
            value={f.servicio_id ?? ''}
            onChange={(e) => set('servicio_id', e.target.value ? Number(e.target.value) : null)}
            disabled={!f.sede_id}
          >
            <option value="">—</option>
            {serviciosDeSede.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
                {s.activo ? '' : ' (inactivo)'}
              </option>
            ))}
          </select>
        </label>
        {campoTexto('piso', 'Piso')}
      </div>

      <h4 className="grupo-tit">Clasificación</h4>
      <div className="form-grid">
        <label className="field">
          <span>Clase biomédica</span>
          <select
            value={txt(f.clase_biomedica)}
            onChange={(e) => set('clase_biomedica', e.target.value || null)}
          >
            <option value="">—</option>
            {CLASES_BIOMEDICAS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Clase de uso</span>
          <select
            value={txt(f.clase_uso)}
            onChange={(e) => set('clase_uso', e.target.value || null)}
          >
            <option value="">—</option>
            {CLASES_USO.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Clasificación según riesgo</span>
          <select
            value={txt(f.clasificacion_riesgo)}
            onChange={(e) => set('clasificacion_riesgo', (e.target.value || null) as never)}
          >
            <option value="">—</option>
            {RIESGOS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Tecnología predominante</span>
          <select
            value={txt(f.tecnologia_predominante)}
            onChange={(e) => set('tecnologia_predominante', e.target.value || null)}
          >
            <option value="">—</option>
            {TECNOLOGIAS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      <h4 className="grupo-tit">Fabricante</h4>
      <div className="form-grid">
        <label className="field">
          <span>Elegir fabricante</span>
          <select
            value=""
            onChange={(e) => {
              const fab = fabricantes.find((x) => x.id === Number(e.target.value))
              if (!fab) return
              // Autocompleta los campos (siguen siendo editables).
              setF((prev) => ({
                ...prev,
                fabricante: fab.nombre,
                anio_fabricacion: fab.anio_fabricacion,
                pais_fabricante: fab.pais,
                ciudad_fabricante: fab.ciudad,
                direccion_fabricante: fab.direccion,
                telefono_fabricante: fab.telefono,
                correo_fabricante: fab.correo,
              }))
            }}
          >
            <option value="">— Seleccionar para autocompletar —</option>
            {fabricantes.map((fab) => (
              <option key={fab.id} value={fab.id}>
                {fab.nombre}
              </option>
            ))}
          </select>
        </label>
        {campoTexto('fabricante', 'Fabricante')}
        <label className="field">
          <span>Año de fabricación</span>
          <input
            type="number"
            min={1900}
            max={2100}
            value={f.anio_fabricacion ?? ''}
            onChange={(e) =>
              set('anio_fabricacion', e.target.value ? Number(e.target.value) : null)
            }
          />
        </label>
        {CAMPOS_FABRICANTE.slice(1).map(([campo, label]) => campoTexto(campo, label))}
      </div>

      <h4 className="grupo-tit">Representante</h4>
      <div className="form-grid">
        <label className="field">
          <span>Elegir representante</span>
          <select
            value=""
            onChange={(e) => {
              const r = representantes.find((x) => x.id === Number(e.target.value))
              if (!r) return
              // Autocompleta los campos (siguen siendo editables).
              setF((prev) => ({
                ...prev,
                representante: r.nombre,
                pais_representante: r.pais,
                ciudad_representante: r.ciudad,
                direccion_representante: r.direccion,
                telefono_representante: r.telefono,
                correo_representante: r.correo,
              }))
            }}
          >
            <option value="">— Seleccionar para autocompletar —</option>
            {representantes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
        </label>
        {CAMPOS_REPRESENTANTE.map(([campo, label]) => campoTexto(campo, label))}
      </div>

      <h4 className="grupo-tit">Especificaciones técnicas</h4>
      <div className="form-grid">
        {CAMPOS_TECNICOS.map(([campo, label]) => campoTexto(campo, label))}
      </div>
      <label className="field">
        <span>Fuente de alimentación</span>
        <MultiSelect
          opciones={FUENTES_ALIMENTACION}
          seleccionadas={f.fuentes_alimentacion}
          onChange={(v) => set('fuentes_alimentacion', v)}
        />
      </label>

      <h4 className="grupo-tit">Documentación</h4>
      <div className="form-grid">
        <label className="field">
          <span>Manuales</span>
          <MultiSelect
            opciones={MANUALES_OPCIONES}
            seleccionadas={f.manuales}
            onChange={(v) => set('manuales', v)}
          />
        </label>
        <label className="field">
          <span>Planos</span>
          <MultiSelect
            opciones={PLANOS_OPCIONES}
            seleccionadas={f.planos}
            onChange={(v) => set('planos', v)}
          />
        </label>
      </div>
      <label className="field">
        <span>Recomendaciones del fabricante (una por línea)</span>
        <SelectorPlantillaTexto
          categoria="recomendaciones"
          contenido={f.recomendaciones_fabricante.join('\n')}
          onCargar={(texto) => set('recomendaciones_fabricante', texto.split('\n'))}
        />
        <textarea
          rows={3}
          value={f.recomendaciones_fabricante.join('\n')}
          onChange={(e) => set('recomendaciones_fabricante', e.target.value.split('\n'))}
        />
      </label>

      <h4 className="grupo-tit">Adquisición y garantía</h4>
      <div className="form-grid">
        <label className="field">
          <span>Modo de adquisición</span>
          <select
            value={txt(f.modo_adquisicion)}
            onChange={(e) => set('modo_adquisicion', e.target.value || null)}
          >
            <option value="">—</option>
            {MODOS_ADQUISICION.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Propiedad</span>
          <select
            value={txt(f.propiedad)}
            onChange={(e) => set('propiedad', (e.target.value || null) as never)}
          >
            <option value="">—</option>
            {PROPIEDADES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Fecha de adquisición</span>
          <input
            type="date"
            value={txt(f.fecha_adquisicion)}
            onChange={(e) => set('fecha_adquisicion', e.target.value || null)}
          />
        </label>
        <label className="field">
          <span>Costo</span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={txt(f.costo_adquisicion)}
            onChange={(e) => set('costo_adquisicion', e.target.value || null)}
          />
        </label>
        {campoTexto('orden_compra', 'Orden de compra')}
        <label className="field">
          <span>Fecha inicial de garantía</span>
          <input
            type="date"
            value={txt(f.fecha_inicial_garantia)}
            onChange={(e) => set('fecha_inicial_garantia', e.target.value || null)}
          />
        </label>
        <label className="field">
          <span>Fecha final de garantía</span>
          <input
            type="date"
            value={txt(f.fecha_final_garantia)}
            onChange={(e) => set('fecha_final_garantia', e.target.value || null)}
          />
        </label>
      </div>

      <h4 className="grupo-tit">Instalación</h4>
      <div className="form-grid">
        <label className="field">
          <span>Fecha de instalación</span>
          <input
            type="date"
            value={txt(f.fecha_instalacion)}
            onChange={(e) => set('fecha_instalacion', e.target.value || null)}
          />
        </label>
        <label className="field">
          <span>Fecha de funcionamiento</span>
          <input
            type="date"
            value={txt(f.fecha_funcionamiento)}
            onChange={(e) => set('fecha_funcionamiento', e.target.value || null)}
          />
        </label>
      </div>

      <h4 className="grupo-tit">Registro sanitario (INVIMA)</h4>
      <div className="form-grid">
        {campoTexto('registro_invima', 'Registro INVIMA')}
        <label className="field">
          <span>Fecha de vencimiento INVIMA</span>
          <input
            type="date"
            value={txt(f.fecha_vencimiento_invima)}
            onChange={(e) => set('fecha_vencimiento_invima', e.target.value || null)}
          />
        </label>
      </div>

      <h4 className="grupo-tit">Mantenimiento y operación</h4>
      <div className="form-grid">
        <label className="field">
          <span>Periodicidad de mantenimiento</span>
          <select
            value={f.periodicidad_mantenimiento ?? ''}
            onChange={(e) => set('periodicidad_mantenimiento', e.target.value || null)}
          >
            <option value="">Selecciona…</option>
            <option value="mensual">Mensual</option>
            <option value="bimensual">Bimensual</option>
            <option value="trimestral">Trimestral</option>
            <option value="cuatrimestral">Cuatrimestral</option>
            <option value="semestral">Semestral</option>
            <option value="anual">Anual</option>
            <option value="no_aplica">No aplica</option>
            {f.periodicidad_mantenimiento &&
              !['mensual', 'bimensual', 'trimestral', 'cuatrimestral', 'semestral', 'anual', 'no_aplica'].includes(
                f.periodicidad_mantenimiento,
              ) && (
                <option value={f.periodicidad_mantenimiento}>
                  {f.periodicidad_mantenimiento} (valor anterior)
                </option>
              )}
          </select>
        </label>
        <label className="field">
          <span>Último mantenimiento realizado</span>
          <input
            type="date"
            value={f.fecha_ultimo_mantenimiento ?? ''}
            onChange={(e) => set('fecha_ultimo_mantenimiento', e.target.value || null)}
          />
          <span className="muted small">
            Opcional. Si lo dejas vacío, se usa la fecha de la última orden de trabajo
            completada.
          </span>
        </label>
        <label className="field">
          <span>Periodicidad de calibración</span>
          <select
            value={f.periodicidad_calibracion ?? ''}
            onChange={(e) => set('periodicidad_calibracion', e.target.value || null)}
          >
            <option value="">Selecciona…</option>
            <option value="mensual">Mensual</option>
            <option value="bimensual">Bimensual</option>
            <option value="trimestral">Trimestral</option>
            <option value="cuatrimestral">Cuatrimestral</option>
            <option value="semestral">Semestral</option>
            <option value="anual">Anual</option>
            <option value="no_aplica">No aplica</option>
            {f.periodicidad_calibracion &&
              !['mensual', 'bimensual', 'trimestral', 'cuatrimestral', 'semestral', 'anual', 'no_aplica'].includes(
                f.periodicidad_calibracion,
              ) && (
                <option value={f.periodicidad_calibracion}>
                  {f.periodicidad_calibracion} (valor anterior)
                </option>
              )}
          </select>
          <span className="muted small">
            Solo equipos que requieren calibración. La próxima se calcula desde la última
            OT de calibración completada.
          </span>
        </label>
      </div>
      <div className="form-grid">
        <label className="field-check">
          <input
            type="checkbox"
            checked={f.calibracion_si}
            onChange={(e) => {
              set('calibracion_si', e.target.checked)
              if (e.target.checked) set('calibracion_no', false)
            }}
          />
          <span>Calibración SÍ</span>
        </label>
        <label className="field-check">
          <input
            type="checkbox"
            checked={f.calibracion_no}
            onChange={(e) => {
              set('calibracion_no', e.target.checked)
              if (e.target.checked) set('calibracion_si', false)
            }}
          />
          <span>Calibración NO</span>
        </label>
        <label className="field-check">
          <input
            type="checkbox"
            checked={f.equipo_movil}
            onChange={(e) => {
              set('equipo_movil', e.target.checked)
              if (e.target.checked) set('equipo_fijo', false)
            }}
          />
          <span>Equipo móvil</span>
        </label>
        <label className="field-check">
          <input
            type="checkbox"
            checked={f.equipo_fijo}
            onChange={(e) => {
              set('equipo_fijo', e.target.checked)
              if (e.target.checked) set('equipo_movil', false)
            }}
          />
          <span>Equipo fijo</span>
        </label>
      </div>
      <label className="field">
        <span>Accesorios</span>
        <textarea
          rows={2}
          value={txt(f.accesorios)}
          onChange={(e) => set('accesorios', e.target.value || null)}
        />
      </label>
      <label className="field">
        <span>Descripción funcional</span>
        <SelectorPlantillaTexto
          categoria="descripcion_funcional"
          contenido={txt(f.descripcion_funcional)}
          onCargar={(texto) => set('descripcion_funcional', texto || null)}
        />
        <textarea
          rows={2}
          value={txt(f.descripcion_funcional)}
          onChange={(e) => set('descripcion_funcional', e.target.value || null)}
        />
      </label>

      <div className="modal-actions">
        <button type="button" className="btn-ghost" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn-primary" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}
