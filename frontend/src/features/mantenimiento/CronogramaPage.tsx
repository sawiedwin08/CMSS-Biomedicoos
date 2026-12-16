import { CalendarRange, ChevronLeft, ChevronRight, Printer, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import type { Equipo } from '../../entities/equipo'
import { listarEquipos } from '../inventario/equiposApi'
import { obtenerTodasOrdenesTrabajo } from './mantenimientoApi'

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

const PERIODO_MESES: Record<string, number> = {
  mensual: 1,
  bimensual: 2,
  trimestral: 3,
  cuatrimestral: 4,
  semestral: 6,
  anual: 12,
  // periodicidades por días: en una matriz mensual se marcan todos los meses
  semanal: 1,
  quincenal: 1,
}

// Nº de meses entre repeticiones (null si no aplica / desconocida).
function intervaloMeses(periodicidad: string | null | undefined): number | null {
  const p = periodicidad?.trim().toLowerCase().replace(/\s+/g, '_')
  if (!p || p === 'no_aplica') return null
  return p in PERIODO_MESES ? PERIODO_MESES[p] : null
}

// Marca los 12 meses del año en los que cae una actividad, proyectando desde la base.
function mesesDelAnio(base: string | null, periodicidad: string | null | undefined, anio: number): boolean[] {
  const res = Array<boolean>(12).fill(false)
  const n = intervaloMeses(periodicidad)
  if (n == null || !base) return res
  const partes = base.slice(0, 10).split('-').map(Number)
  if (partes.length < 2 || Number.isNaN(partes[0]) || Number.isNaN(partes[1])) return res
  const baseAbs = partes[0] * 12 + (partes[1] - 1)
  for (let m = 0; m < 12; m++) {
    const abs = anio * 12 + m
    if (abs >= baseAbs && (abs - baseAbs) % n === 0) res[m] = true
  }
  return res
}

const esNoAplica = (p: string | null | undefined) =>
  !p || p.trim().toLowerCase().replace(/\s+/g, '_') === 'no_aplica'

interface FilaCron {
  equipo: Equipo
  prev: boolean[]
  calib: boolean[]
}

export function CronogramaPage() {
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [ultimaCalib, setUltimaCalib] = useState<Map<number, string>>(new Map())
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [anio, setAnio] = useState(() => new Date().getFullYear())
  const [busqueda, setBusqueda] = useState('')
  // Mes seleccionado (0-11) para filtrar solo equipos con actividad ese mes; null = todos.
  const [mesFiltro, setMesFiltro] = useState<number | null>(null)

  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const [eqs, ots] = await Promise.all([listarEquipos(), obtenerTodasOrdenesTrabajo()])
        if (!vivo) return
        const calib = new Map<number, string>()
        for (const o of ots) {
          if (o.tipo === 'calibracion' && o.estado === 'completada' && o.fecha_cierre) {
            const prev = calib.get(o.equipo_id)
            if (!prev || o.fecha_cierre > prev) calib.set(o.equipo_id, o.fecha_cierre)
          }
        }
        setEquipos(eqs)
        setUltimaCalib(calib)
      } catch {
        if (vivo) setError('No se pudo cargar el cronograma.')
      } finally {
        if (vivo) setCargando(false)
      }
    })()
    return () => {
      vivo = false
    }
  }, [])

  const filas = useMemo<FilaCron[]>(() => {
    const texto = busqueda.trim().toLowerCase()
    return equipos
      .map<FilaCron>((e) => {
        const basePrev =
          e.ultimo_mantenimiento_efectivo || e.fecha_instalacion || e.fecha_funcionamiento || `${anio}-01-01`
        const prev = mesesDelAnio(basePrev, e.periodicidad_mantenimiento, anio)

        let calib = Array<boolean>(12).fill(false)
        if (!esNoAplica(e.periodicidad_calibracion)) {
          const baseCal =
            ultimaCalib.get(e.id!) || e.fecha_instalacion || e.fecha_funcionamiento || `${anio}-01-01`
          calib = mesesDelAnio(baseCal, e.periodicidad_calibracion, anio)
        }
        return { equipo: e, prev, calib }
      })
      // Solo equipos con al menos una actividad periódica programada en el año.
      .filter((f) => f.prev.some(Boolean) || f.calib.some(Boolean))
      // Si hay mes seleccionado, solo los que tienen actividad ese mes.
      .filter((f) => (mesFiltro == null ? true : f.prev[mesFiltro] || f.calib[mesFiltro]))
      .filter((f) => {
        if (!texto) return true
        const e = f.equipo
        return (
          e.codigo_interno.toLowerCase().includes(texto) ||
          e.nombre.toLowerCase().includes(texto) ||
          (e.servicio_nombre?.toLowerCase().includes(texto) ?? false)
        )
      })
      .sort((a, b) => a.equipo.codigo_interno.localeCompare(b.equipo.codigo_interno))
  }, [equipos, ultimaCalib, anio, busqueda, mesFiltro])

  return (
    <div className="stack">
      <div className="card">
        <div className="detail-head">
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarRange size={20} /> Cronograma anual
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }} className="no-print">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button className="btn btn-ghost btn-ico" onClick={() => setAnio((a) => a - 1)} title="Año anterior">
                <ChevronLeft size={16} />
              </button>
              <strong style={{ minWidth: 48, textAlign: 'center' }}>{anio}</strong>
              <button className="btn btn-ghost btn-ico" onClick={() => setAnio((a) => a + 1)} title="Año siguiente">
                <ChevronRight size={16} />
              </button>
            </div>
            <button className="btn btn-primary btn-ico" onClick={() => window.print()}>
              <Printer size={16} /> Imprimir
            </button>
          </div>
        </div>

        <div className="em-toolbar" style={{ marginTop: 4 }}>
          <div className="cron-leyenda">
            <span className="cron-badge cron-p">P</span> Preventivo
            <span className="cron-badge cron-c" style={{ marginLeft: 12 }}>C</span> Calibración
            {mesFiltro != null && (
              <button
                className="btn btn-ghost btn-ico no-print"
                style={{ marginLeft: 12, fontSize: '0.8rem', padding: '2px 8px' }}
                onClick={() => setMesFiltro(null)}
              >
                Mes: {MESES[mesFiltro]} ✕
              </button>
            )}
          </div>
          <div className="dt-search no-print">
            <Search size={15} />
            <input
              placeholder="Buscar código, nombre o servicio…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        {error && <div className="alert-error">{error}</div>}

        {cargando ? (
          <div className="muted" style={{ padding: 16 }}>Cargando cronograma…</div>
        ) : (
          <div
            className="docs-tabla-container cron-scroll"
            style={{ marginTop: 12, maxHeight: 640, overflowY: 'auto' }}
          >
            <table className="docs-tabla cron-tabla">
              <thead>
                <tr>
                  <th className="cron-col-eq">Equipo</th>
                  <th className="cron-info">Marca</th>
                  <th className="cron-info">Modelo</th>
                  <th className="cron-info">Serial</th>
                  <th className="cron-info">Ubic.</th>
                  <th className="cron-info">Placa</th>
                  <th className="cron-info">INVIMA</th>
                  {MESES.map((m, i) => (
                    <th
                      key={m}
                      className={`cron-mes-th ${mesFiltro === i ? 'activo' : ''}`}
                      title={mesFiltro === i ? 'Quitar filtro de mes' : `Ver solo equipos con actividad en ${m}`}
                      onClick={() => setMesFiltro((prev) => (prev === i ? null : i))}
                    >
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filas.length === 0 && (
                  <tr>
                    <td colSpan={19} className="muted" style={{ padding: 20, textAlign: 'center' }}>
                      {mesFiltro != null
                        ? `No hay equipos con mantenimiento o calibración en ${MESES[mesFiltro]} de ${anio}. Selecciona otro mes en los encabezados.`
                        : `No hay equipos con mantenimiento o calibración programados para ${anio}.`}
                    </td>
                  </tr>
                )}
                {filas.map(({ equipo: e, prev, calib }) => (
                  <tr key={e.id}>
                    <td className="cron-col-eq" title={`${e.codigo_interno} · ${e.nombre}`}>
                      <span style={{ fontWeight: 600 }}>
                        {e.nombre.length > 11 ? `${e.nombre.slice(0, 11)}…` : e.nombre}
                      </span>
                    </td>
                    <td className="cron-info" title={e.marca ?? ''}>{e.marca || '—'}</td>
                    <td className="cron-info" title={e.modelo ?? ''}>{e.modelo || '—'}</td>
                    <td className="cron-info" title={e.serial_fabricante ?? ''}>{e.serial_fabricante || '—'}</td>
                    <td className="cron-info" title={e.piso ?? ''}>{e.piso || '—'}</td>
                    <td className="cron-info" title={e.numero_activo ?? ''}>{e.numero_activo || '—'}</td>
                    <td className="cron-info" title={e.registro_invima ?? ''}>{e.registro_invima || '—'}</td>
                    {MESES.map((_, m) => (
                      <td key={m} className="cron-mes-td">
                        {prev[m] && <span className="cron-badge cron-p">P</span>}
                        {calib[m] && <span className="cron-badge cron-c">C</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
