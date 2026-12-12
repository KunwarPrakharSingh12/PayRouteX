import { useState } from 'react'
import { Ago } from '@/components/Ago'
import { type Column, DataTable } from '@/components/DataTable'
import { PageHeader, Panel } from '@/components/Panel'
import { ProviderTag } from '@/components/ProviderHealth'
import { ROUTING_PARTS } from '@/components/RoutingScore'
import { QueryBoundary } from '@/components/QueryBoundary'
import { EmptyState, SkeletonRows } from '@/components/states'
import { useHoldWhileHovered } from '@/hooks/useHoldWhileHovered'
import { PolicyEditor } from '@/features/routing/PolicyEditor'
import { useRoutingDecisions, useRoutingSnapshot } from '@/features/routing/queries'
import { ScoreTable } from '@/features/routing/ScoreTable'
import { PaymentDrawer } from '@/features/transactions/PaymentDrawer'
import { fmtTime } from '@/lib/format'
import type { RoutingDecisionSummary } from '@/types'

const HISTORY_LIMIT = 40

const columns: Column<RoutingDecisionSummary>[] = [
  { key: 'at', header: 'Time', render: (d) => <span className="mono">{fmtTime(d.at, true)}</span> },
  { key: 'payment', header: 'Payment', render: (d) => <span className="mono font-medium text-fg">{d.paymentId}</span> },
  { key: 'selected', header: 'Selected', render: (d) => (d.selected ? <ProviderTag id={d.selected} /> : <span className="text-err">None</span>) },
  { key: 'considered', header: 'Considered', render: (d) => <span className="mono text-fg-2">{d.considered.map((p) => p.slice(-1)).join(' ') || '—'}</span>, hideBelow: 'md' },
  {
    key: 'excluded', header: 'Excluded', hideBelow: 'md',
    render: (d) => (d.excluded.length ? <span className="mono text-err">{d.excluded.map((p) => p.slice(-1)).join(' ')}</span> : <span className="text-fg-3">—</span>),
  },
  { key: 'reason', header: 'Reason', render: (d) => <span className="block max-w-[420px] truncate text-fg-2" title={d.reason}>{d.reason}</span>, hideBelow: 'lg' },
  { key: 'age', header: 'Age', render: (d) => <Ago iso={d.at} />, hideBelow: 'xl' },
]

export function RoutingPage() {
  const snapshot = useRoutingSnapshot()
  const decisions = useRoutingDecisions(HISTORY_LIMIT)
  const [paymentId, setPaymentId] = useState<string | null>(null)
  const hold = useHoldWhileHovered(decisions.data, 'decisions')

  return (
    <>
      <PageHeader title="Routing" description="How the router scores eligible providers and why each payment was sent where it was." />
      <div className="space-y-3">
        <Panel title="Current provider scores" description="Evaluated continuously from live provider metrics" flush>
          <QueryBoundary query={snapshot} skeleton={<SkeletonRows rows={4} />}>
            {(s) => (
              <>
                <ScoreTable rows={s.scores} weights={s.weights} highlight={s.preferred} highlightLabel="Preferred" caption="Current routing scores" />
                <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-3 py-2 text-[11px] text-fg-3" aria-label="Score bar legend">
                  {ROUTING_PARTS.map((p) => (
                    <li key={p.key} className="flex items-center gap-1.5"><span aria-hidden className="inline-block h-2 w-2 rounded-xs" style={{ background: p.color }} />{p.label} × {s.weights[p.weight]}</li>
                  ))}
                  <li className="ml-auto">DOWN providers are excluded; DEGRADED providers are penalised ×{s.weights.degradedPenalty}</li>
                </ul>
              </>
            )}
          </QueryBoundary>
        </Panel>

        <div className="grid gap-3 xl:grid-cols-3">
          <Panel title="Routing decision history" description="Select a decision to inspect its scores; updates pause while hovering" className="xl:col-span-2" flush>
            <div {...hold.hoverHandlers}>
              <QueryBoundary query={decisions} skeleton={<SkeletonRows rows={8} />} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No routing decisions yet" hint="Decisions are recorded as payments are routed." />}>
                {(live) => <DataTable caption="Routing decision history" columns={columns} rows={hold.shown ?? live} rowKey={(d) => d.id} onRowClick={(d) => setPaymentId(d.paymentId)} />}
              </QueryBoundary>
            </div>
          </Panel>
          <Panel title="Routing policy" description="Weights applied to every decision">
            <QueryBoundary query={snapshot} skeleton={<SkeletonRows rows={5} />}>{(s) => <PolicyEditor current={s.weights} />}</QueryBoundary>
          </Panel>
        </div>
      </div>
      <PaymentDrawer id={paymentId} onClose={() => setPaymentId(null)} />
    </>
  )
}
