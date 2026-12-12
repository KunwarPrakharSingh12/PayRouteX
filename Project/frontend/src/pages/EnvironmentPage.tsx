import { Badge } from '@/components/Badge'
import { Metric } from '@/components/Metric'
import { PageHeader, Panel } from '@/components/Panel'
import { Button } from '@/components/Button'
import { useProviders } from '@/features/providers/queries'
import { config } from '@/lib/config'
import { fmtDateTime } from '@/lib/format'
import { useTransport } from '@/lib/realtime'

const TRANSPORT_TEXT = {
  simulation: 'In-browser simulator tick',
  stream: 'Server-Sent Events from /api/stream',
  polling: `Polling every ${config.pollIntervalMs / 1000}s`,
} as const

export function EnvironmentPage() {
  const probe = useProviders()
  const transport = useTransport()
  const connection = probe.isError ? (probe.data ? 'Degraded (stale data)' : 'Unreachable') : probe.data ? 'Connected' : 'Checking…'

  return (
    <>
      <PageHeader title="Environment" description="How this console is configured to obtain its data." />
      <div className="grid gap-3 xl:grid-cols-2">
        <Panel title="Runtime configuration" bodyClassName="grid grid-cols-2 gap-x-4 gap-y-4 p-3">
          <Metric label="Environment" value={config.envName} />
          <Metric label="Data mode" value={<Badge tone={config.dataMode === 'live' ? 'ok' : 'info'}>{config.dataMode}</Badge>} sub={config.dataMode === 'live' ? 'Spring Boot API' : 'In-browser stateful simulator'} />
          <Metric label="API base URL" value={config.dataMode === 'simulation' ? 'n/a' : config.apiBaseUrl || 'same origin (/api)'} />
          <Metric label="Real-time transport" value={TRANSPORT_TEXT[transport]} />
          <Metric label="Request timeout" value={config.requestTimeoutMs / 1000} unit="s" />
          <Metric label="Stale after" value={config.staleAfterMs / 1000} unit="s without updates" />
        </Panel>
        <Panel title="Backend connection" actions={<Button size="sm" onClick={() => void probe.refetch()} disabled={probe.isFetching}>{probe.isFetching ? 'Checking…' : 'Check now'}</Button>} bodyClassName="space-y-3 p-3">
          <div className="grid grid-cols-2 gap-4">
            <Metric label="Status" value={connection} tone={probe.isError ? 'err' : probe.data ? 'ok' : 'neutral'} />
            <Metric label="Last successful response" value={probe.dataUpdatedAt ? fmtDateTime(new Date(probe.dataUpdatedAt).toISOString()) : '—'} />
          </div>
          {probe.isError && <p className="text-[12px] text-err" role="alert">{probe.error.message}</p>}
          <p className="text-[12px] text-fg-3">
            {config.dataMode === 'live'
              ? 'Live mode never substitutes generated data. If the API is unreachable, pages show an error state and any previously received data is marked stale.'
              : 'Simulation mode generates synthetic, internally consistent data for development and demos. Switch with VITE_DATA_MODE=live once the backend is available.'}
          </p>
        </Panel>
        <Panel title="Security" className="xl:col-span-2">
          <p className="text-[12px] text-fg-2">PayRouteX is a payment-orchestration simulator. The console stores no card numbers, credentials, API secrets or private keys, and all providers are sandbox or synthetic.</p>
        </Panel>
      </div>
    </>
  )
}
