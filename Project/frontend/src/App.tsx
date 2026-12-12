import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppShell } from './layouts/AppShell'

// Route-level code splitting keeps the charting library out of the initial bundle.
const AnomaliesPage = lazy(() => import('./pages/AnomaliesPage').then((m) => ({ default: m.AnomaliesPage })))
const DocsPage = lazy(() => import('./pages/DocsPage').then((m) => ({ default: m.DocsPage })))
const EnvironmentPage = lazy(() => import('./pages/EnvironmentPage').then((m) => ({ default: m.EnvironmentPage })))
const IncidentsPage = lazy(() => import('./pages/IncidentsPage').then((m) => ({ default: m.IncidentsPage })))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))
const OverviewPage = lazy(() => import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })))
const ProvidersPage = lazy(() => import('./pages/ProvidersPage').then((m) => ({ default: m.ProvidersPage })))
const RoutingPage = lazy(() => import('./pages/RoutingPage').then((m) => ({ default: m.RoutingPage })))
const SimulationPage = lazy(() => import('./pages/SimulationPage').then((m) => ({ default: m.SimulationPage })))
const SystemHealthPage = lazy(() => import('./pages/SystemHealthPage').then((m) => ({ default: m.SystemHealthPage })))
const TransactionsPage = lazy(() => import('./pages/TransactionsPage').then((m) => ({ default: m.TransactionsPage })))

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<OverviewPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="providers" element={<ProvidersPage />} />
        <Route path="routing" element={<RoutingPage />} />
        <Route path="anomalies" element={<AnomaliesPage />} />
        <Route path="incidents" element={<IncidentsPage />} />
        <Route path="simulation" element={<SimulationPage />} />
        <Route path="system-health" element={<SystemHealthPage />} />
        <Route path="docs" element={<DocsPage />} />
        <Route path="environment" element={<EnvironmentPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
