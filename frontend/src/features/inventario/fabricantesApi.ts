import type { Fabricante } from '../../entities/fabricante'
import { api } from '../../shared/api/client'

export interface DatosFabricante {
  nombre: string
  anio_fabricacion: number | null
  pais: string | null
  ciudad: string | null
  direccion: string | null
  telefono: string | null
  correo: string | null
  activo: boolean
}

export async function listarFabricantes(): Promise<Fabricante[]> {
  const { data } = await api.get<Fabricante[]>('/fabricantes')
  return data
}

export async function crearFabricante(payload: DatosFabricante): Promise<Fabricante> {
  const { data } = await api.post<Fabricante>('/fabricantes', payload)
  return data
}

export async function actualizarFabricante(
  id: number,
  payload: DatosFabricante,
): Promise<Fabricante> {
  const { data } = await api.put<Fabricante>(`/fabricantes/${id}`, payload)
  return data
}

export async function eliminarFabricante(id: number): Promise<void> {
  await api.delete(`/fabricantes/${id}`)
}
