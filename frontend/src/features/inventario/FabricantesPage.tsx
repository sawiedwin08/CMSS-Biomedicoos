import { Pencil, Trash2 } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'

import type { Fabricante } from '../../entities/fabricante'
import { useAuth } from '../../shared/auth/AuthContext'
import DataTable, { type Columna } from '../../shared/ui/DataTable'
import { cerrarAlClicFuera } from '../../shared/ui/overlay'
import {
  actualizarFabricante,
  crearFabricante,
  type DatosFabricante,
  eliminarFabricante,
  listarFabricantes,
} from './fabricantesApi'

function detalleError(err: unknown, porDefecto: string): string {
  return (
    (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
    porDefecto
  )
}

export function FabricantesPage() {
  const { puede } = useAuth()
  const puedeCrear = puede('inventario:crear')
  const puedeEditar = puede('inventario:editar')
  const puedeEliminar = puede('inventario:eliminar')

  const [fabricantes, setFabricantes] = useState<Fabricante[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [editando, setEditando] = useState<Fabricante | null>(null)

  async function cargar() {
    setFabricantes(await listarFabricantes())
  }

  useEffect(() => {
    cargar()
      .catch((err) => setError(detalleError(err, 'No se pudieron cargar los fabricantes.')))
      .finally(() => setCargando(false))
  }, [])

  async function borrar(f: Fabricante) {
    if (!window.confirm(`¿Eliminar el fabricante "${f.nombre}"?`)) return
    setError(null)
    setMensaje(null)
    try {
      await eliminarFabricante(f.id)
      await cargar()
      setMensaje('Fabricante eliminado.')
    } catch (err) {
      setError(detalleError(err, 'No se pudo eliminar el fabricante.'))
    }
  }

  if (cargando) return <div className="muted">Cargando fabricantes…</div>

  const columnas: Columna<Fabricante>[] = [
    { id: 'nombre', header: 'Fabricante', accessorFn: (f) => f.nombre },
    { id: 'anio', header: 'Año fab.', accessorFn: (f) => f.anio_fabricacion ?? '—' },
    { id: 'pais', header: 'País', accessorFn: (f) => f.pais || '—' },
    { id: 'ciudad', header: 'Ciudad', accessorFn: (f) => f.ciudad || '—' },
    { id: 'direccion', header: 'Dirección', accessorFn: (f) => f.direccion || '—' },
    { id: 'telefono', header: 'Teléfono', accessorFn: (f) => f.telefono || '—' },
    { id: 'correo', header: 'Correo', accessorFn: (f) => f.correo || '—' },
    {
      id: 'estado',
      header: 'Estado',
      accessorFn: (f) => f.activo,
      cell: ({ row }) => {
        const f = row.original
        return (
          <span className={f.activo ? 'estado-ok' : 'estado-off'}>
            {f.activo ? 'Activo' : 'Inactivo'}
          </span>
        )
      },
    },
    {
      id: 'acciones',
      header: '',
      enableSorting: false,
      cell: ({ row }) => {
        const f = row.original
        return (
          <>
            {puedeEditar && (
              <button
                className="icon-btn"
                title="Editar"
                onClick={() => {
                  setError(null)
                  setMensaje(null)
                  setEditando(f)
                }}
              >
                <Pencil size={16} />
              </button>
            )}
            {puedeEliminar && (
              <button className="icon-btn" title="Eliminar" onClick={() => borrar(f)}>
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
      {puedeCrear && (
        <FabricanteForm
          titulo="Nuevo fabricante"
          onGuardar={async (datos) => {
            await crearFabricante(datos)
            await cargar()
            setMensaje('Fabricante creado correctamente.')
          }}
          onError={setError}
          reiniciar
        />
      )}

      <div className="card">
        {mensaje && <div className="alert-ok">{mensaje}</div>}
        {error && <div className="alert-error">{error}</div>}

        <DataTable
          columns={columnas}
          data={fabricantes}
          title="Fabricantes"
          initialPageSize={15}
        />
      </div>

      {editando && (
        <div className="modal-overlay" onMouseDown={cerrarAlClicFuera(() => setEditando(null))}>
          <div className="modal card" onClick={(e) => e.stopPropagation()}>
            <FabricanteForm
              titulo="Editar fabricante"
              inicial={editando}
              onGuardar={async (datos) => {
                await actualizarFabricante(editando.id, datos)
                setEditando(null)
                await cargar()
                setMensaje('Fabricante actualizado.')
              }}
              onError={setError}
              onCancelar={() => setEditando(null)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function FabricanteForm({
  titulo,
  inicial,
  onGuardar,
  onError,
  onCancelar,
  reiniciar,
}: {
  titulo: string
  inicial?: Fabricante
  onGuardar: (datos: DatosFabricante) => Promise<void>
  onError: (msg: string) => void
  onCancelar?: () => void
  reiniciar?: boolean
}) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  const [anio, setAnio] = useState(inicial?.anio_fabricacion?.toString() ?? '')
  const [pais, setPais] = useState(inicial?.pais ?? '')
  const [ciudad, setCiudad] = useState(inicial?.ciudad ?? '')
  const [direccion, setDireccion] = useState(inicial?.direccion ?? '')
  const [telefono, setTelefono] = useState(inicial?.telefono ?? '')
  const [correo, setCorreo] = useState(inicial?.correo ?? '')
  const [activo, setActivo] = useState(inicial?.activo ?? true)
  const [guardando, setGuardando] = useState(false)

  const enModal = Boolean(onCancelar)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    try {
      await onGuardar({
        nombre: nombre.trim(),
        anio_fabricacion: anio.trim() ? Number(anio) : null,
        pais: pais.trim() || null,
        ciudad: ciudad.trim() || null,
        direccion: direccion.trim() || null,
        telefono: telefono.trim() || null,
        correo: correo.trim() || null,
        activo,
      })
      if (reiniciar) {
        setNombre('')
        setAnio('')
        setPais('')
        setCiudad('')
        setDireccion('')
        setTelefono('')
        setCorreo('')
        setActivo(true)
      }
    } catch (err) {
      onError(detalleError(err, 'No se pudo guardar el fabricante.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className={enModal ? '' : 'card form-inline'} onSubmit={onSubmit}>
      <h3>{titulo}</h3>
      <div className="form-grid">
        <label className="field">
          <span>Fabricante</span>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} required minLength={2} />
        </label>
        <label className="field">
          <span>Año de fabricación</span>
          <input
            type="number"
            min={1900}
            max={2100}
            value={anio}
            onChange={(e) => setAnio(e.target.value)}
          />
        </label>
        <label className="field">
          <span>País</span>
          <input value={pais} onChange={(e) => setPais(e.target.value)} />
        </label>
        <label className="field">
          <span>Ciudad</span>
          <input value={ciudad} onChange={(e) => setCiudad(e.target.value)} />
        </label>
        <label className="field">
          <span>Dirección</span>
          <input value={direccion} onChange={(e) => setDireccion(e.target.value)} />
        </label>
        <label className="field">
          <span>Teléfono</span>
          <input value={telefono} onChange={(e) => setTelefono(e.target.value)} />
        </label>
        <label className="field">
          <span>Correo</span>
          <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
        </label>
      </div>
      <label className="check-row">
        <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
        <span>Fabricante activo</span>
      </label>
      <div className={enModal ? 'modal-actions' : ''} style={{ marginTop: 8 }}>
        {onCancelar && (
          <button type="button" className="btn-ghost" onClick={onCancelar}>
            Cancelar
          </button>
        )}
        <button type="submit" className="btn-primary" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}
