import { Metric } from '@/components/Metric'
import { Segmented } from '@/components/controls'
import { fmtCompact, fmtInr, fmtInt, fmtPct } from '@/lib/format'
import type { Overview } from '@/types'

export const WINDOW_OPTIONS = [
  { value: '5', label: '5 min' },
  { value: '10', label: '10 min' },
  { value: '15', label: '15 min' },
] as const

const CELL = 'border-b border-r border-line px-3 py-2.5'

export function KpiStrip({ data, windowMinutes, onWindowChange }: { data: Overview; windowMinutes: string; onWindowChange: (v: string) => void }) {
  const t = data.totals
  const idle = t.total === 0
  return (
    <section aria-label="Key metrics" className="grid grid-cols-2 overflow-hidden rounded-md border-l border-t border-line bg-surface sm:grid-cols-3 lg:grid-cols-5 [&>*]:min-w-0">
      <Metric className={CELL} label="Total transactions" value={fmtInt(t.total)} sub={`last ${data.windowMinutes} min`} size="lg" />
      <Metric className={CELL} label="Successful" value={fmtInt(t.successful)} sub="incl. fallback recoveries" size="lg" />
      <Metric className={CELL} label="Failed" value={fmtInt(t.failed)} tone={t.failed > 0 && t.failed / Math.max(1, t.total) > 0.05 ? 'err' : 'neutral'} sub="after all attempts" size="lg" />
      <Metric
        className={CELL}
        label="Success rate"
        value={idle ? '—' : fmtPct(t.successRate)}
        tone={idle ? 'neutral' : t.successRate < 0.95 ? 'err' : t.successRate < 0.985 ? 'warn' : 'neutral'}
        sub={idle ? 'no traffic in window' : 'end-to-end'}
        size="lg"
      />
      <Metric className={CELL} label="Simulated volume" value={fmtInr(t.volumeInr)} sub="normalised to INR" size="lg" />
      <Metric className={CELL} label="Avg latency" value={idle ? '—' : Math.round(t.avgLatencyMs)} unit={idle ? undefined : 'ms'} sub="end-to-end" size="lg" />
      <Metric className={CELL} label="p95 latency" value={idle ? '—' : Math.round(t.p95LatencyMs)} unit={idle ? undefined : 'ms'} tone={t.p95LatencyMs > 2000 ? 'warn' : 'neutral'} sub="end-to-end" size="lg" />
      <Metric className={CELL} label="Active incidents" value={t.activeIncidents} tone={t.activeIncidents ? 'err' : 'neutral'} sub={t.activeIncidents ? 'needs attention' : 'none open'} size="lg" />
      <Metric className={CELL} label="Active anomalies" value={fmtCompact(t.activeAnomalies)} tone={t.activeAnomalies ? 'warn' : 'neutral'} sub={t.activeAnomalies ? 'under observation' : 'none detected'} size="lg" />
      <div className={`${CELL} flex flex-col justify-center gap-1`}>
        <span className="eyebrow">Window</span>
        <Segmented label="Time window" value={windowMinutes} onChange={onWindowChange} options={WINDOW_OPTIONS} />
      </div>
    </section>
  )
}
