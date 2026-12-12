import { useMemo } from 'react'
import { Legend, TimeSeriesChart, type ChartSeries } from '@/components/TimeSeriesChart'
import { fmtInt, fmtMs, fmtPct } from '@/lib/format'
import { PROVIDER_COLOR } from '@/lib/providers'
import { PROVIDER_IDS, type OverviewPoint } from '@/types'

const PERFORMANCE_SERIES: ChartSeries[] = [
  { key: 'successes', label: 'Successful', color: 'var(--fg-3)', kind: 'bar', stackId: 'req', format: fmtInt },
  { key: 'failures', label: 'Failed', color: 'var(--err)', kind: 'bar', stackId: 'req', format: fmtInt },
  { key: 'avgLatencyMs', label: 'Avg latency', color: 'var(--fg)', kind: 'line', axis: 'right', format: fmtMs },
  { key: 'p95LatencyMs', label: 'p95 latency', color: 'var(--accent)', kind: 'line', axis: 'right', dashed: true, format: fmtMs },
]

export function PerformanceChart({ points }: { points: OverviewPoint[] }) {
  return (
    <div className="space-y-2">
      <Legend series={PERFORMANCE_SERIES} />
      <TimeSeriesChart data={points} series={PERFORMANCE_SERIES} height={240} rightFormat={(v) => `${Math.round(v)}ms`} ariaLabel="Payments per interval with average and p95 latency" />
    </div>
  )
}

const SHARE_SERIES: ChartSeries[] = PROVIDER_IDS.map((id) => ({
  key: id, label: id, color: PROVIDER_COLOR[id], kind: 'area', stackId: 'share', format: (v) => fmtPct(v, 0),
}))

export function RoutingDistributionChart({ points }: { points: OverviewPoint[] }) {
  const data = useMemo(() => points.map((p) => ({ t: p.t, ...p.share })), [points])
  return (
    <div className="space-y-2">
      <Legend series={SHARE_SERIES} />
      <TimeSeriesChart data={data} series={SHARE_SERIES} height={240} leftFormat={(v) => `${Math.round(v * 100)}%`} leftDomain={[0, 1]} ariaLabel="Share of provider attempts over time" />
    </div>
  )
}
