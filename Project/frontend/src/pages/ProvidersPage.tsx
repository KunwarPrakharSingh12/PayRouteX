import { useSearchParams } from 'react-router-dom'
import { Ago } from '@/components/Ago'
import { type Column, DataTable } from '@/components/DataTable'
import { PageHeader, Panel } from '@/components/Panel'
import { Sparkline } from '@/components/Sparkline'
import { ProviderHealth, ProviderTag } from '@/components/ProviderHealth'
import { QueryBoundary } from '@/components/QueryBoundary'
import { EmptyState, SkeletonRows } from '@/components/states'
import { ProviderDetail } from '@/features/providers/ProviderDetail'
import { useProviders } from '@/features/providers/queries'
import { fmtInt, fmtPct, humanize } from '@/lib/format'
import { HEALTH_COLOR } from '@/lib/providers'
import type { Provider } from '@/types'

const columns: Column<Provider>[] = [
  { key: 'provider', header: 'Provider', render: (p) => <ProviderTag id={p.id} name={p.name} /> },
  { key: 'health', header: 'Health', render: (p) => <ProviderHealth state={p.state} score={p.healthScore} recovering={p.recovering} /> },
  { key: 'availability', header: 'Availability', align: 'right', render: (p) => fmtPct(p.availability, 2), hideBelow: 'lg' },
  { key: 'success', header: 'Success', align: 'right', render: (p) => <span className="font-semibold">{fmtPct(p.successRate, 1)}</span> },
  { key: 'avg', header: 'Avg', align: 'right', render: (p) => `${Math.round(p.avgLatencyMs)} ms` },
  { key: 'p95', header: 'p95', align: 'right', render: (p) => `${Math.round(p.p95LatencyMs)} ms`, hideBelow: 'md' },
  { key: 'load', header: 'Load', align: 'right', render: (p) => fmtPct(p.load, 0), hideBelow: 'md' },
  { key: 'share', header: 'Traffic', align: 'right', render: (p) => <span className="font-semibold">{fmtPct(p.trafficShare, 0)}</span> },
  { key: 'trend', header: 'Latency trend', hideBelow: 'md', render: (p) => <Sparkline values={p.sparkline.latency} width={84} height={22} color={HEALTH_COLOR[p.state]} label={`${p.name} latency`} /> },
  { key: 'requests', header: 'Requests', align: 'right', render: (p) => fmtInt(p.requests), hideBelow: 'lg' },
  { key: 'failures', header: 'Failures', align: 'right', render: (p) => fmtInt(p.failures), hideBelow: 'lg' },
  { key: 'timeouts', header: 'Timeouts', align: 'right', render: (p) => fmtInt(p.timeouts), hideBelow: 'xl' },
  {
    key: 'transition', header: 'Last transition', hideBelow: 'xl',
    render: (p) => (p.lastTransition ? <span title={p.lastTransition.reason}>{humanize(p.lastTransition.to)} · <Ago iso={p.lastTransition.at} /></span> : <span className="text-fg-3">None</span>),
  },
]

export function ProvidersPage() {
  const [params, setParams] = useSearchParams()
  const providers = useProviders()
  const selectedId = params.get('provider')

  const select = (id: string) => setParams({ provider: id }, { replace: true })

  return (
    <>
      <PageHeader title="Providers" description="Health, performance and traffic allocation for each payment provider sandbox, with fault-injection controls." />
      <QueryBoundary query={providers} skeleton={<SkeletonRows rows={6} />} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No providers reported" hint="The backend returned an empty provider list." />}>
        {(list) => {
          const selected = list.find((p) => p.id === selectedId) ?? list.find((p) => p.state !== 'HEALTHY') ?? list[0]
          return (
            <div className="space-y-3">
              <Panel title="Provider status" description="Click a row to inspect or control a provider" flush>
                <DataTable caption="Provider status" columns={columns} rows={list} rowKey={(p) => p.id} selectedKey={selected.id} onRowClick={(p) => select(p.id)} />
              </Panel>
              <ProviderDetail key={selected.id} provider={selected} />
            </div>
          )
        }}
      </QueryBoundary>
    </>
  )
}
