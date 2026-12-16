import { Search, Wrench } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import {
  type Equipo,
  proximoMantenimiento,
  semaforoVencimiento,
  type SemaforoVencimiento,
} from '../../entities/equipo'
import { useAuth } from '../../shared/auth/AuthContext'
import { listarEquipos } from '../inventario/equiposApi'
import { CrearOTModal } from './CrearOTModal'
import { obtenerTodasOrdenesTrabajo, type TipoMantenimiento } from './mantenimientoApi'

// Tipo de vencimiento a consultar.
type TipoVenc = 'mantenimiento' | 'calibracion' | 'invima' | 'garantia'
const TIPOS_VENC: { value: TipoVenc; label: string; fechaLabel: string }[] = [
  { value: 'mantenimiento', label: 'Mantenimiento', fechaLabel: 'Próximo mant.' },
  { value: 'calibracion', label: 'Calibración', fechaLabel: 'Próxima calib.' },
  { value: 'invima', label: 'INVIMA', fechaLabel: 'Vence INVIMA' },
  { value: 'garantia', label: 'Garantía', fechaLabel: 'Vence garantía' },
]

// Solo Mantenimiento y Calibración generan OT; INVIMA/Garantía son solo visualización.
const GENERA_OT: Record<TipoVenc, boolean> = {
  mantenimiento: true,
  calibracion: true,
  invima: false,
  garantia: false,
}

type Periodo = 'todos' | 'vencidos' | 'mes' | 'd30' | 'd60' | 'd90'
const PERIODOS_RAPIDOS: { value: Periodo; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'vencidos', label: 'Vencidos' },
  { value: 'd30', label: 'Próx. 30 d' },
  { value: 'd60', label: 'Próx. 60 d' },
  { value: 'd90', label: 'Próx. 90 d' },
]

const PILL: Record<SemaforoVencimiento, string> = {
  rojo: 'invima-rojo',
  amarillo: 'invima-amarillo',
  verde: 'invima-verde',
}

const LS_TIPO = 'mant_venc_tipo'
const LS_PERIODO = 'mant_venc_periodo'
const LS_BUSQUEDA = 'mant_equipos_busqueda'

function mesActual(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

interface Fila {
  equipo: Equipo
  fecha: string | null
  dias: number | null
  estado: SemaforoVencimiento | null
}

const esNoAplica = (p: string | null | undefined) =>
  !p || p.trim().toLowerCase().replace(/\s+/g, '_') === 'no_aplica'

// Fecha de vencimiento según el tipo consultado (null si no aplica para ese equipo).
// La base de proyección usa el mismo plan B que el Cronograma (instalación →
// funcionamiento) para que los equipos sin historial también aparezcan en los
// vencimientos y coincidan con lo que se ve en el cronograma.
function fechaVencDe(e: Equipo, tipo: TipoVenc, ultimaCalib: Map<number, string>): string | null {
  switch (tipo) {
    case 'mantenimiento': {
      const base =
        e.ultimo_mantenimiento_efectivo || e.fecha_instalacion || e.fecha_funcionamiento
      return proximoMantenimiento(base, e.periodicidad_mantenimiento)
    }
    case 'calibracion': {
      if (esNoAplica(e.periodicidad_calibracion)) return null
      const base =
        (ultimaCalib.get(e.id!) ?? null) || e.fecha_instalacion || e.fecha_funcionamiento
      return proximoMantenimiento(base, e.periodicidad_calibracion)
    }
    case 'invima':
      return e.fecha_vencimiento_invima
    case 'garantia':
      return e.fecha_final_garantia
  }
}

export function EquiposMantener() {
  const { puede } = useAuth()
  const puedeCrear = puede('mantenimiento:crear')

  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [otAbiertas, setOtAbiertas] = useState<Set<number>>(new Set())
  const [ultimaCalib, setUltimaCalib] = useState<Map<number, string>>(new Map())
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)

  const [tipoVenc, setTipoVenc] = useState<TipoVenc>(() => {
    try {
      return (localStorage.getItem(LS_TIPO) as TipoVenc) || 'mantenimiento'
    } catch {
      return 'mantenimiento'
    }
  })
  const [periodo, setPeriodo] = useState<Periodo>(() => {
    try {
      return (localStorage.getItem(LS_PERIODO) as Periodo) || 'todos'
    } catch {
      return 'todos'
    }
  })
  const [mesSel, setMesSel] = useState<string>(mesActual())
  const [busqueda, setBusqueda] = useState(() => {
    try {
      return localStorage.getItem(LS_BUSQUEDA) || ''
    } catch {
      return ''
    }
  })
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set())
  const [generarPara, setGenerarPara] = useState<number[] | null>(null)

  const generaOT = GENERA_OT[tipoVenc]
  const muestraAcciones = puedeCrear && generaOT

  // Persistencia
  useEffect(() => {
    try {
      localStorage.setItem(LS_TIPO, tipoVenc)
    } catch {
      /* ignore */
    }
  }, [tipoVenc])
  useEffect(() => {
    try {
      localStorage.setItem(LS_PERIODO, periodo)
    } catch {
      /* ignore */
    }
  }, [periodo])
  useEffect(() => {
    try {
      localStorage.setItem(LS_BUSQUEDA, busqueda)
    } catch {
      /* ignore */
    }
  }, [busqueda])

  // Al cambiar de tipo, limpiar la selección (los equipos listados cambian).
  useEffect(() => {
    setSeleccion(new Set())
  }, [tipoVenc])

  async function cargarDatos() {
    try {
      const [eqs, ots] = await Promise.all([listarEquipos(), obtenerTodasOrdenesTrabajo()])
      setEquipos(eqs)
      const abiertas = new Set<number>()
      const calib = new Map<number, string>()
      for (const o of ots) {
        if (o.estado === 'pendiente' || o.estado === 'en_progreso') abiertas.add(o.equipo_id)
        // Última calibración completada (por fecha de cierre) por equipo.
        if (o.tipo === 'calibracion' && o.estado === 'completada' && o.fecha_cierre) {
          const prev = calib.get(o.equipo_id)
          if (!prev || o.fecha_cierre > prev) calib.set(o.equipo_id, o.fecha_cierre)
        }
      }
      setOtAbiertas(abiertas)
      setUltimaCalib(calib)
    } catch {
      setError('No se pudieron cargar los equipos.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filas = useMemo<Fila[]>(() => {
    const texto = busqueda.trim().toLowerCase()
    return equipos
      .map<Fila>((e) => {
        const fecha = fechaVencDe(e, tipoVenc, ultimaCalib)
        const s = fecha ? semaforoVencimiento(fecha) : null
        return { equipo: e, fecha, dias: s?.dias ?? null, estado: s?.estado ?? null }
      })
      .filter((f) => {
        if (f.fecha == null) return false // sin fecha para este tipo → no aplica
        if (periodo === 'todos') return true
        if (periodo === 'vencidos') return f.dias != null && f.dias < 0
        if (periodo === 'mes') return f.fecha.slice(0, 7) === mesSel
        const n = periodo === 'd30' ? 30 : periodo === 'd60' ? 60 : 90
        return f.dias != null && f.dias >= 0 && f.dias <= n
      })
      .filter((f) => {
        if (!texto) return true
        const e = f.equipo
        return (
          e.codigo_interno.toLowerCase().includes(texto) ||
          e.nombre.toLowerCase().includes(texto) ||
          (e.servicio_nombre?.toLowerCase().includes(texto) ?? false)
        )
      })
      .sort((a, b) => (a.dias ?? 1e9) - (b.dias ?? 1e9))
  }, [equipos, tipoVenc, periodo, mesSel, busqueda, ultimaCalib])

  // Seleccionables: visibles que NO tienen ya una OT abierta.
  const idsVisibles = filas
    .map((f) => f.equipo.id!)
    .filter((id) => id && !otAbiertas.has(id))
  const todosSeleccionados = idsVisibles.length > 0 && idsVisibles.every((id) => seleccion.has(id))

  function toggle(id: number) {
    setSeleccion((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  function toggleTodos() {
    setSeleccion(() => (todosSeleccionados ? new Set() : new Set(idsVisibles)))
  }

  const seleccionados = [...seleccion]
  const fechaLabel = TIPOS_VENC.find((t) => t.value === tipoVenc)!.fechaLabel
  // Tipo de OT sugerido al generar desde este filtro.
  const tipoOTInicial: TipoMantenimiento = tipoVenc === 'calibracion' ? 'calibracion' : 'preventivo'
  const nCols = muestraAcciones ? 7 : 5

  if (cargando) return <div className="muted">Cargando equipos…</div>

  return (
    <div className="stack">
      <div className="card">
        <div className="detail-head">
          <h2 style={{ margin: 0 }}>Equipos por vencimiento</h2>
        </div>

        {/* Filtro: tipo de vencimiento */}
        <div className="filtros" style={{ margin: '4px 0 0' }}>
          {TIPOS_VENC.map((t) => (
            <button
              key={t.value}
              className={`btn ${tipoVenc === t.value ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setTipoVenc(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Filtro: periodo (rangos rápidos + selector de mes) + búsqueda */}
        <div className="em-toolbar" style={{ marginTop: 8 }}>
          <div className="filtros" style={{ margin: 0, alignItems: 'center' }}>
            {PERIODOS_RAPIDOS.map((p) => (
              <button
                key={p.value}
                className={`btn ${periodo === p.value ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setPeriodo(p.value)}
              >
                {p.label}
              </button>
            ))}
            <label
              className={`em-mes ${periodo === 'mes' ? 'activo' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <span className="muted small">Mes:</span>
              <input
                type="month"
                value={mesSel}
                onChange={(e) => {
                  setMesSel(e.target.value || mesActual())
                  setPeriodo('mes')
                }}
                style={{ padding: '4px 6px' }}
              />
            </label>
          </div>
          <div className="dt-search">
            <Search size={15} />
            <input
              placeholder="Buscar código, nombre o servicio…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        {!generaOT && (
          <p className="muted small" style={{ margin: '8px 0 0' }}>
            Vista informativa: {tipoVenc === 'invima' ? 'INVIMA' : 'garantía'} no genera orden de trabajo.
          </p>
        )}

        {error && <div className="alert-error">{error}</div>}
        {mensaje && <div className="alert-ok">{mensaje}</div>}

        {/* Barra de acciones en lote (solo mantenimiento/calibración) */}
        {muestraAcciones && seleccionados.length > 0 && (
          <div className="em-bulk">
            <span>{seleccionados.length} equipo(s) seleccionado(s)</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn-ghost" onClick={() => setSeleccion(new Set())}>
                Limpiar
              </button>
              <button className="btn-primary btn-ico" onClick={() => setGenerarPara(seleccionados)}>
                <Wrench size={16} /> Generar OT ({seleccionados.length})
              </button>
            </div>
          </div>
        )}

        <div className="docs-tabla-container" style={{ marginTop: 12 }}>
          <table className="docs-tabla">
            <thead>
              <tr>
                {muestraAcciones && (
                  <th style={{ width: 36 }}>
                    <input type="checkbox" checked={todosSeleccionados} onChange={toggleTodos} />
                  </th>
                )}
                <th>Código</th>
                <th>Nombre</th>
                <th>Servicio</th>
                <th>{fechaLabel}</th>
                <th>Estado</th>
                {muestraAcciones && <th style={{ textAlign: 'right' }}>Acción</th>}
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 ? (
                <tr>
                  <td className="dt-empty" colSpan={nCols}>
                    No hay equipos para este filtro.
                  </td>
                </tr>
              ) : (
                filas.map(({ equipo: e, fecha, dias, estado }) => {
                  const enProceso = otAbiertas.has(e.id!)
                  return (
                    <tr key={e.id}>
                      {muestraAcciones && (
                        <td>
                          <input
                            type="checkbox"
                            checked={seleccion.has(e.id!)}
                            disabled={enProceso}
                            title={enProceso ? 'Ya tiene un mantenimiento en proceso' : ''}
                            onChange={() => toggle(e.id!)}
                          />
                        </td>
                      )}
                      <td style={{ fontWeight: 600 }}>{e.codigo_interno}</td>
                      <td className="docs-nombre-col">{e.nombre}</td>
                      <td className="docs-usuario-col">{e.servicio_nombre || '—'}</td>
                      <td className="docs-usuario-col">{fecha || '—'}</td>
                      <td>
                        {estado ? (
                          <span className={`invima-venc ${PILL[estado]}`} title={fecha ?? ''}>
                            {dias != null && dias < 0
                              ? `vencido ${Math.abs(dias)} d`
                              : dias === 0
                                ? 'vence hoy'
                                : `en ${dias} d`}
                          </span>
                        ) : (
                          <span className="muted small">—</span>
                        )}
                      </td>
                      {muestraAcciones && (
                        <td className="docs-acciones-col">
                          {enProceso ? (
                            <span className="em-enproceso">
                              <Wrench size={13} /> En proceso
                            </span>
                          ) : (
                            <button
                              className="btn-ghost btn-ico"
                              style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                              onClick={() => setGenerarPara([e.id!])}
                            >
                              <Wrench size={14} /> OT
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {generarPara && (
        <CrearOTModal
          equipoIds={generarPara}
          tipoInicial={tipoOTInicial}
          onClose={() => setGenerarPara(null)}
          onSuccess={() => {
            setGenerarPara(null)
            setSeleccion(new Set())
            setMensaje('Órdenes de trabajo generadas correctamente.')
            setTimeout(() => setMensaje(null), 4000)
            cargarDatos()
          }}
        />
      )}
    </div>
  )
}
