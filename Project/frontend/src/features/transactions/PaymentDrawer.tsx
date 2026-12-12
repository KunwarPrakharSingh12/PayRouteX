import type { ReactNode } from 'react'
import { StatusBadge } from '@/components/Badge'
import { DataTable, type Column } from '@/components/DataTable'
import { SideDrawer } from '@/components/Overlay'
import { Metric } from '@/components/Metric'
import { ProviderTag } from '@/components/ProviderHealth'
import { QueryBoundary } from '@/components/QueryBoundary'
import { SkeletonRows } from '@/components/states'
import { Timeline, type TimelineItem } from '@/components/Timeline'
import { ScoreTable } from '@/features/routing/ScoreTable'
import { fmtDateTime, fmtMoney, fmtMs, fmtTime, humanize } from '@/lib/format'
import type { Payment, PaymentAttempt } from '@/types'
import { usePayment } from './queries'

const attemptColumns: Column<PaymentAttempt>[] = [
  { key: 'n', header: '#', render: (a) => a.attempt },
  { key: 'provider', header: 'Provider', render: (a) => <ProviderTag id={a.provider} /> },
  { key: 'status', header: 'Result', render: (a) => <StatusBadge status={a.status} /> },
  { key: 'latency', header: 'Latency', align: 'right', render: (a) => fmtMs(a.latencyMs) },
  { key: 'error', header: 'Error code', render: (a) => (a.errorCode ? <span className="mono">{a.errorCode}</span> : <span className="text-fg-3">—</span>) },
  { key: 'at', header: 'Started', render: (a) => <span className="mono">{fmtTime(a.startedAt, true)}</span> },
]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-line last:border-b-0">
      <h3 className="eyebrow px-4 pb-1.5 pt-3">{title}</h3>
      {children}
    </section>
  )
}

const LIFECYCLE_TONE = { OK: 'ok', WARN: 'warn', FAIL: 'err' } as const

function PaymentDetail({ p }: { p: Payment }) {
  const lifecycle: TimelineItem[] = (p.lifecycle ?? []).map((l, i) => ({
    key: `${l.key}-${i}`, at: l.at, title: l.label, detail: l.detail, tone: LIFECYCLE_TONE[l.status],
  }))
  return (
    <div>
      <Section title="Overview">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 pb-4 sm:grid-cols-3">
          <Metric label="Status" value={<StatusBadge status={p.status} />} />
          <Metric label="Amount" value={fmtMoney(p.amount, p.currency)} />
          <Metric label="Method" value={humanize(p.method)} />
          <Metric label="Merchant" value={p.merchant} />
          <Metric label="Created" value={fmtDateTime(p.createdAt)} />
          <Metric label="Completed" value={p.completedAt ? fmtDateTime(p.completedAt) : 'In flight'} />
          <Metric label="End-to-end latency" value={p.status === 'PROCESSING' ? '…' : fmtMs(p.latencyMs)} />
          <Metric label="Attempts" value={p.attempts} />
          <Metric label="Final provider" value={p.provider ? <ProviderTag id={p.provider} /> : '—'} />
        </div>
      </Section>
      <Section title="Lifecycle">
        <div className="px-4 pb-4"><Timeline items={lifecycle} withMs /></div>
      </Section>
      <Section title="Provider attempts">
        <DataTable caption="Provider attempts" columns={attemptColumns} rows={p.attemptLog ?? []} rowKey={(a) => String(a.attempt)} />
      </Section>
      {p.routing && (
        <Section title="Routing decision">
          <div className="px-4 pb-2 text-[12px] text-fg-2">
            <span className="mono text-fg-3">{p.routing.id}</span> · {p.routing.reason}
          </div>
          <ScoreTable rows={p.routing.scores} weights={p.routing.weights} highlight={p.routing.selected} highlightLabel="Selected" caption="Scores at routing time" />
          <p className="px-4 pb-3 pt-2 text-[11px] text-fg-3">Scores are the values the router held at decision time. Fallback attempts re-select among the remaining eligible providers.</p>
        </Section>
      )}
      <Section title="Audit trail">
        <ul className="px-4 pb-4 text-[12px]">
          {(p.audit ?? []).map((a, i) => (
            <li key={i} className="flex gap-3 border-b border-line py-1 last:border-b-0">
              <span className="mono w-[88px] shrink-0 text-fg-3">{fmtTime(a.at, true)}</span>
              <span className="w-28 shrink-0 text-fg-2">{a.actor}</span>
              <span className="mono min-w-0 break-words text-fg">{a.action}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}

export function PaymentDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const query = usePayment(id)
  return (
    <SideDrawer open={!!id} onClose={onClose} title={id ?? 'Payment'} subtitle="Transaction investigation">
      <QueryBoundary query={query} skeleton={<SkeletonRows rows={10} />}>{(p) => <PaymentDetail p={p} />}</QueryBoundary>
    </SideDrawer>
  )
}
