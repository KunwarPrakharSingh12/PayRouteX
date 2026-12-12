import { useState } from 'react'
import { Segmented, Tabs } from '@/components/controls'
import { DataTable, type Column } from '@/components/DataTable'
import { Panel } from '@/components/Panel'
import { QueryBoundary } from '@/components/QueryBoundary'
import { EmptyState, Skeleton } from '@/components/states'
import { Timeline } from '@/components/Timeline'
import { Legend, TimeSeriesChart, type ChartSeries } from '@/components/TimeSeriesChart'
import { ProviderTag } from '@/components/ProviderHealth'
import { fmtDateTime, fmtInt, fmtMs, fmtPct, humanize } from '@/lib/format'
import { PROVIDER_COLOR } from '@/lib/providers'
import type { Provider, ProviderError, StateTransition } from '@/types'
import { ProviderControls } from './ProviderControls'
import { useProviderMetrics } from './queries'

type Tab = 'performance' | 'transitions' | 'errors' | 'controls'
const TABS = [
  { value: 'performance', label: 'Performance' },
  { value: 'transitions', label: 'Health transitions' },
  { value: 'errors', label: 'Recent errors' },
  { value: 'controls', label: 'Simulation controls' },
] as const

const WINDOWS = [{ value: '5', label: '5 min' }, { value: '10', label: '10 min' }, { value: '15', label: '15 min' }] as const

const OUTCOME_SERIES: ChartSeries[] = [
  { key: 'successes', label: 'Successful', color: 'var(--fg-3)', kind: 'bar', stackId: 'o', format: fmtInt },
  { key: 'failures', label: 'Failed', color: 'var(--err)', kind: 'bar', stackId: 'o', format: fmtInt },
]
const LATENCY_SERIES: ChartSeries[] = [
  { key: 'avgLatencyMs', label: 'Avg latency', color: 'var(--fg)', kind: 'line', format: fmtMs },
  { key: 'p95LatencyMs', label: 'p95 latency', color: 'var(--accent)', kind: 'line', dashed: true, format: fmtMs },
]

const errorColumns: Column<ProviderError>[] = [
  { key: 'at', header: 'Time', render: (e) => <span className="mono">{fmtDateTime(e.at)}</span> },
  { key: 'code', header: 'Error code', render: (e) => <span className="mono font-medium">{e.code}</span> },
  { key: 'payment', header: 'Payment', render: (e) => <span className="mono text-fg-2">{e.paymentId}</span> },
  { key: 'latency', header: 'Latency', align: 'right', render: (e) => fmtMs(e.latencyMs) },
]

const TRANSITION_TONE = { HEALTHY: 'ok', DEGRADED: 'warn', DOWN: 'err' } as const

function transitionItems(ts: StateTransition[]) {
  return ts.map((t, i) => ({
    key: `${t.at}-${i}`, at: t.at, title: `${humanize(t.from)} → ${humanize(t.to)}`, detail: t.reason, tone: TRANSITION_TONE[t.to],
  }))
}

export function ProviderDetail({ provider }: { provider: Provider }) {
  const [tab, setTab] = useState<Tab>('performance')
  const [win, setWin] = useState('10')
  const metrics = useProviderMetrics(provider.id, Number(win))

  return (
    <Panel
      title={`${provider.name} detail`}
      description={`${fmtPct(provider.availability, 2)} availability · ${fmtInt(provider.requests)} attempts, ${fmtInt(provider.failures)} failures, ${fmtInt(provider.timeouts)} timeouts (last 5 min)`}
      actions={<ProviderTag id={provider.id} />}
      flush
    >
      <div className="px-3 pt-1"><Tabs label="Provider detail sections" value={tab} onChange={setTab} tabs={TABS} /></div>
      {tab === 'controls' ? (
        <ProviderControls provider={provider} />
      ) : (
        <QueryBoundary query={metrics} skeleton={<Skeleton className="m-3 h-64" />}>
          {(m) => (
            <div className="p-3">
              {tab === 'performance' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] text-fg-3">10-second intervals</span>
                    <Segmented label="Time window" value={win} onChange={setWin} options={WINDOWS} />
                  </div>
                  {m.series.length < 2 ? (
                    <EmptyState title="Not enough data" hint="Metrics for this provider have not accumulated yet." />
                  ) : (
                    <div className="grid gap-4 xl:grid-cols-2">
                      <div><div className="eyebrow mb-1">Success / failure trend</div><Legend series={OUTCOME_SERIES} /><TimeSeriesChart data={m.series} series={OUTCOME_SERIES} height={190} ariaLabel="Provider attempts by outcome" /></div>
                      <div><div className="eyebrow mb-1">Latency</div><Legend series={LATENCY_SERIES} /><TimeSeriesChart data={m.series} series={LATENCY_SERIES} height={190} leftFormat={(v) => `${Math.round(v)}ms`} ariaLabel="Provider latency" /></div>
                      <div className="xl:col-span-2">
                        <div className="eyebrow mb-1">Traffic share</div>
                        <TimeSeriesChart data={m.series} series={[{ key: 'trafficShare', label: 'Traffic share', color: PROVIDER_COLOR[provider.id], kind: 'area', format: (v) => fmtPct(v, 0) }]} height={150} leftFormat={(v) => `${Math.round(v * 100)}%`} leftDomain={[0, 1]} ariaLabel="Provider traffic share over time" />
                      </div>
                    </div>
                  )}
                </div>
              )}
              {tab === 'transitions' &&
                (m.transitions.length ? <Timeline items={transitionItems(m.transitions)} /> : <EmptyState title="No health transitions" hint="This provider has stayed in its current state during the retained history." />)}
              {tab === 'errors' && (
                <DataTable caption="Recent provider errors" columns={errorColumns} rows={m.recentErrors} rowKey={(e) => `${e.paymentId}-${e.at}`} empty={<EmptyState title="No recent errors" hint="No failed or timed-out attempts recorded." />} />
              )}
            </div>
          )}
        </QueryBoundary>
      )}
    </Panel>
  )
}
