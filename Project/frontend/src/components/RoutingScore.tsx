import { fmtPct } from '@/lib/format'
import type { RoutingScoreRow, RoutingWeights } from '@/types'

const PARTS = [
  { key: 'successScore', weight: 'success', label: 'Success', color: 'var(--prov-a)' },
  { key: 'latencyScore', weight: 'latency', label: 'Latency', color: 'var(--prov-b)' },
  { key: 'healthScore', weight: 'health', label: 'Health', color: 'var(--ok)' },
  { key: 'loadScore', weight: 'load', label: 'Load', color: 'var(--fg-3)' },
] as const

export const ROUTING_PARTS = PARTS

/** Stacked bar showing each weighted component's contribution to the final score. */
export function RoutingScore({ row, weights }: { row: RoutingScoreRow; weights: RoutingWeights }) {
  const contributions = PARTS.map((p) => ({ ...p, value: weights[p.weight] * row[p.key] }))
  const summary = contributions.map((c) => `${c.label} ${c.value.toFixed(3)}`).join(', ')
  return (
    <div className="flex items-center gap-2" title={`${summary}. Final ${row.finalScore.toFixed(3)}`}>
      <div role="img" aria-label={`Score contributions: ${summary}`} className="flex h-2 w-28 overflow-hidden rounded-xs bg-surface-3">
        {row.eligible &&
          contributions.map((c) => <span key={c.key} style={{ width: `${c.value * 100}%`, background: c.color }} />)}
      </div>
      <span className="w-12 text-right font-semibold text-fg">{row.eligible ? row.finalScore.toFixed(3) : '—'}</span>
    </div>
  )
}

export const shareLabel = (row: RoutingScoreRow) => (row.eligible ? fmtPct(row.trafficShare, 1) : '0.0%')
