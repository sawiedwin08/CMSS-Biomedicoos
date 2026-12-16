export interface Fabricante {
  id: number
  nombre: string
  anio_fabricacion: number | null
  pais: string | null
  ciudad: string | null
  direccion: string | null
  telefono: string | null
  correo: string | null
  activo: boolean
}
