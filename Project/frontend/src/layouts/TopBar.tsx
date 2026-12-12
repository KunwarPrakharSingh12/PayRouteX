import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { Bell, Menu, RefreshCw } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Ago } from '@/components/Ago'
import { Badge, SeverityBadge, StatusBadge, type Tone } from '@/components/Badge'
import { Button } from '@/components/Button'
import { Popover } from '@/components/Popover'
import { useAnomalies } from '@/features/anomalies/queries'
import { useIncidents } from '@/features/incidents/queries'
import { useProviders } from '@/features/providers/queries'
import { config } from '@/lib/config'
import { humanize } from '@/lib/format'
import { useTransport } from '@/lib/realtime'

export const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/transactions': 'Transactions',
  '/providers': 'Providers',
  '/routing': 'Routing',
  '/anomalies': 'Anomalies',
  '/incidents': 'Incidents',
  '/simulation': 'Simulation',
  '/system-health': 'System Health',
  '/docs': 'Documentation',
  '/environment': 'Environment',
}

const TRANSPORT_LABEL = { simulation: 'Simulated feed', stream: 'Live stream', polling: `Polling ${config.pollIntervalMs / 1000}s` } as const

function useSystemStatus(): { tone: Tone; label: string } {
  const providers = useProviders()
  if (providers.data === undefined) {
    return providers.isError ? { tone: 'err', label: 'API unreachable' } : { tone: 'neutral', label: 'Checking…' }
  }
  if (providers.isError) return { tone: 'warn', label: 'Data stale' }
  const down = providers.data.filter((p) => p.state === 'DOWN')
  const degraded = providers.data.filter((p) => p.state === 'DEGRADED')
  if (down.length) return { tone: 'err', label: `${down.map((p) => p.name).join(', ')} down` }
  if (degraded.length) return { tone: 'warn', label: `${degraded.map((p) => p.name).join(', ')} degraded` }
  return { tone: 'ok', label: 'All providers healthy' }
}

function Notifications() {
  const incidents = useIncidents({ state: 'ACTIVE' })
  const anomalies = useAnomalies({ state: 'ACTIVE' })
  const inc = incidents.data ?? []
  const anm = anomalies.data ?? []
  const count = inc.length + anm.length
  return (
    <Popover
      className="w-[min(360px,calc(100vw-1rem))]"
      trigger={({ open, toggle, id }) => (
        <Button variant="ghost" aria-haspopup="true" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={`Notifications, ${count} active`} onClick={toggle} className="relative">
          <Bell size={15} aria-hidden />
          {count > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-[15px] rounded-xs bg-err px-1 text-[9.5px] font-semibold leading-[14px] text-white">{count}</span>}
        </Button>
      )}
    >
      {(close) => (
        <div className="max-h-[70vh] overflow-y-auto">
          <div className="border-b border-line px-3 py-2 text-[12px] font-semibold">Active alerts</div>
          {count === 0 && <div className="px-3 py-6 text-center text-[12px] text-fg-3">No active incidents or anomalies.</div>}
          {inc.slice(0, 5).map((i) => (
            <Link key={i.id} to={`/incidents?incident=${i.id}`} onClick={close} className="block border-b border-line px-3 py-2 hover:bg-surface-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-fg">{i.id} · {humanize(i.type)}</span>
                <SeverityBadge severity={i.severity} />
              </div>
              <div className="mt-0.5 text-[11.5px] text-fg-3">{i.provider} · <StatusBadge status={i.state} /> · <Ago iso={i.startedAt} /></div>
            </Link>
          ))}
          {anm.slice(0, 5).map((a) => (
            <Link key={a.id} to={`/anomalies?anomaly=${a.id}`} onClick={close} className="block border-b border-line px-3 py-2 last:border-b-0 hover:bg-surface-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-fg">{a.id} · {humanize(a.metric)}</span>
                <SeverityBadge severity={a.severity} />
              </div>
              <div className="mt-0.5 truncate text-[11.5px] text-fg-3">{a.provider} · {a.summary}</div>
            </Link>
          ))}
        </div>
      )}
    </Popover>
  )
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { pathname } = useLocation()
  const qc = useQueryClient()
  const fetching = useIsFetching() > 0
  const status = useSystemStatus()
  const transport = useTransport()
  const title = ROUTE_TITLES[pathname] ?? 'Not found'
  const providers = useProviders()

  return (
    <header className="sticky top-0 z-20 flex h-12 items-center gap-2 border-b border-line bg-surface px-3 sm:px-4">
      <Button variant="ghost" className="lg:hidden" aria-label="Open navigation" onClick={onMenu}>
        <Menu size={16} aria-hidden />
      </Button>
      <nav aria-label="Breadcrumb" className="min-w-0 text-[12.5px]">
        <ol className="flex items-center gap-1.5">
          <li className="hidden text-fg-3 sm:block">PayRouteX</li>
          <li aria-hidden className="hidden text-fg-3 sm:block">/</li>
          <li aria-current="page" className="truncate font-semibold text-fg">{title}</li>
        </ol>
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <span className="hidden items-center gap-1.5 md:flex" title={`Environment: ${config.envName}; data mode: ${config.dataMode}`}>
          <Badge tone="neutral">{config.envName}</Badge>
          <Badge tone={config.dataMode === 'live' ? 'ok' : 'info'}>{config.dataMode}</Badge>
        </span>
        <span className="inline-flex max-w-[170px] truncate sm:max-w-[240px]" role="status" aria-label="System status">
          <Badge tone={status.tone}>{status.label}</Badge>
        </span>
        <span className="hidden text-[11px] text-fg-3 xl:inline" title="Transport used for real-time updates">
          {TRANSPORT_LABEL[transport]}
          {providers.dataUpdatedAt ? <> · <Ago iso={new Date(providers.dataUpdatedAt).toISOString()} /></> : null}
        </span>
        <Button variant="ghost" aria-label="Refresh all data" title="Refresh all data" onClick={() => void qc.invalidateQueries()}>
          <RefreshCw size={14} className={fetching ? 'animate-spin' : undefined} aria-hidden />
        </Button>
        <Notifications />
      </div>
    </header>
  )
}
