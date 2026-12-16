import {
  Boxes,
  Building2,
  CalendarRange,
  Factory,
  HeartPulse,
  Home,
  Stethoscope,
  Store,
  Truck,
  Wrench,
} from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { DashboardPage } from '../../features/dashboard/DashboardPage'
import { EquiposPage } from '../../features/inventario/EquiposPage'
import { InventarioPage } from '../../features/inventario/InventarioPage'
import { FabricantesPage } from '../../features/inventario/FabricantesPage'
import { RepresentantesPage } from '../../features/inventario/RepresentantesPage'
import { SedesPage } from '../../features/inventario/SedesPage'
import { ServiciosPage } from '../../features/inventario/ServiciosPage'
import { MantenimientoPage } from '../../features/mantenimiento/MantenimientoPage'
import { CronogramaPage } from '../../features/mantenimiento/CronogramaPage'
import { useAuth } from '../../shared/auth/AuthContext'
import { ModuleShell, type NavItem } from '../ModuleShell'

const BASE = '/m/biomedicos'

export function BiomedicosModule() {
  const { usuario, puede } = useAuth()
  if (!usuario?.modulos.includes('biomedicos')) {
    return <Navigate to="/" replace />
  }

  const verInv = puede('inventario:ver')
  const verMant = puede('mantenimiento:ver')
  const verCron = puede('cronograma:ver')
  const items: NavItem[] = [
    { to: '', icono: Home, texto: 'Inicio', visible: true },
    { to: 'cronograma', icono: CalendarRange, texto: 'Cronograma', visible: verCron },
    { to: 'equipos', icono: HeartPulse, texto: 'Equipos', visible: verInv },
    { to: 'inventario', icono: Boxes, texto: 'Inventario', visible: verInv },
    { to: 'sedes', icono: Building2, texto: 'Sedes', visible: verInv },
    { to: 'servicios', icono: Store, texto: 'Servicios', visible: verInv },
    { to: 'representantes', icono: Truck, texto: 'Representantes', visible: verInv },
    { to: 'fabricantes', icono: Factory, texto: 'Fabricante', visible: verInv },
    { to: 'mantenimiento', icono: Wrench, texto: 'Mantenimiento', visible: verMant },
  ]

  return (
    <ModuleShell
      moduloNombre="Equipos Biomédicos"
      moduloIcono={Stethoscope}
      basePath={BASE}
      items={items}
    >
      <Routes>
        <Route path="" element={<DashboardPage />} />
        {verInv && <Route path="inventario" element={<InventarioPage />} />}
        {verInv && <Route path="equipos" element={<EquiposPage />} />}
        {verInv && <Route path="sedes" element={<SedesPage />} />}
        {verInv && <Route path="servicios" element={<ServiciosPage />} />}
        {verInv && <Route path="representantes" element={<RepresentantesPage />} />}
        {verInv && <Route path="fabricantes" element={<FabricantesPage />} />}
        {verMant && <Route path="mantenimiento" element={<MantenimientoPage />} />}
        {verCron && <Route path="cronograma" element={<CronogramaPage />} />}
        <Route path="*" element={<Navigate to="" replace />} />
      </Routes>
    </ModuleShell>
  )
}
