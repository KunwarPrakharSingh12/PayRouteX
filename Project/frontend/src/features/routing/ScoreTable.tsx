import { Badge } from '@/components/Badge'
import { DataTable, type Column } from '@/components/DataTable'
import { ProviderTag } from '@/components/ProviderHealth'
import { RoutingScore, shareLabel } from '@/components/RoutingScore'
import type { ProviderId, RoutingScoreRow, RoutingWeights } from '@/types'

interface Props {
  rows: RoutingScoreRow[]
  weights: RoutingWeights
  /** Provider flagged as the outcome (preferred or selected). */
  highlight: ProviderId | null
  highlightLabel: string
  caption: string
}

const score = (v: number) => <span className="text-fg-2">{v.toFixed(3)}</span>

export function ScoreTable({ rows, weights, highlight, highlightLabel, caption }: Props) {
  const columns: Column<RoutingScoreRow>[] = [
    {
      key: 'provider', header: 'Provider',
      render: (r) => (
        <span className="flex items-center gap-2">
          <ProviderTag id={r.provider} />
          {r.provider === highlight && <Badge tone="info">{highlightLabel}</Badge>}
        </span>
      ),
    },
    {
      key: 'eligibility', header: 'Eligibility',
      render: (r) => (r.eligible ? <Badge tone="ok">Eligible</Badge> : <span title={r.exclusionReason ?? undefined}><Badge tone="err">Excluded</Badge></span>),
    },
    { key: 'success', header: `Success ×${weights.success}`, align: 'right', render: (r) => score(r.successScore), hideBelow: 'md' },
    { key: 'latency', header: `Latency ×${weights.latency}`, align: 'right', render: (r) => score(r.latencyScore), hideBelow: 'md' },
    { key: 'health', header: `Health ×${weights.health}`, align: 'right', render: (r) => score(r.healthScore), hideBelow: 'md' },
    { key: 'load', header: `Load ×${weights.load}`, align: 'right', render: (r) => score(r.loadScore), hideBelow: 'md' },
    { key: 'final', header: 'Final score', render: (r) => <RoutingScore row={r} weights={weights} /> },
    { key: 'share', header: 'Traffic share', align: 'right', render: (r) => <span className="font-semibold">{shareLabel(r)}</span> },
  ]
  return <DataTable caption={caption} columns={columns} rows={rows} rowKey={(r) => r.provider} rowClassName={(r) => (r.provider === highlight ? 'bg-accent-bg/50' : undefined)} />
}
