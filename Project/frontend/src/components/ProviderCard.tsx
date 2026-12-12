import { cn } from '@/lib/cn'
import { fmtPct, humanize } from '@/lib/format'
import { HEALTH_COLOR, PROVIDER_COLOR } from '@/lib/providers'
import type { Provider } from '@/types'
import { Ago } from './Ago'
import { Metric } from './Metric'
import { Bar, ProviderHealth } from './ProviderHealth'
import { Sparkline } from './Sparkline'

interface Props {
  provider: Provider
  selected?: boolean
  onSelect?: (p: Provider) => void
}

export function ProviderCard({ provider: p, selected, onSelect }: Props) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-xs" style={{ background: PROVIDER_COLOR[p.id] }} />
            <span className="text-[13px] font-semibold text-fg">{p.name}</span>
            <span className="mono text-[11px] text-fg-3">{p.id}</span>
          </div>
        </div>
        <ProviderHealth state={p.state} recovering={p.recovering} />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3">
        <Metric label="Success" value={p.requests || p.state === 'DOWN' ? fmtPct(p.successRate, 1) : '—'} tone={p.successRate < 0.85 ? 'err' : p.successRate < 0.93 ? 'warn' : 'neutral'} />
        <Metric label="Avg latency" value={Math.round(p.avgLatencyMs)} unit="ms" />
        <Metric label="p95" value={Math.round(p.p95LatencyMs)} unit="ms" />
      </div>

      <div className="mt-3 space-y-2">
        <div>
          <div className="mb-1 flex justify-between text-[11px] text-fg-3"><span>Traffic share</span><span className="font-semibold text-fg">{fmtPct(p.trafficShare, 0)}</span></div>
          <Bar value={p.trafficShare} color={PROVIDER_COLOR[p.id]} label={`${p.name} traffic share`} />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-[11px] text-fg-3"><span>Load</span><span className="font-semibold text-fg">{fmtPct(p.load, 0)}</span></div>
          <Bar value={p.load} color={p.load > 0.85 ? 'var(--warn)' : 'var(--fg-3)'} label={`${p.name} load`} />
        </div>
        {p.recovering && (
          <div>
            <div className="mb-1 flex justify-between text-[11px] text-fg-3"><span>Traffic re-admission</span><span className="font-semibold text-fg">{fmtPct(p.recoveryProgress, 0)}</span></div>
            <Bar value={p.recoveryProgress} color="var(--accent)" label={`${p.name} recovery progress`} />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-2">
        <div className="min-w-0 text-[11px] text-fg-3">
          <div className="eyebrow">Last change</div>
          {p.lastTransition ? (
            <div className="truncate text-fg-2" title={p.lastTransition.reason}>
              {humanize(p.lastTransition.from)} → {humanize(p.lastTransition.to)} · <Ago iso={p.lastTransition.at} />
            </div>
          ) : (
            <div className="text-fg-2">No transitions in window</div>
          )}
        </div>
        <Sparkline values={p.sparkline.latency} color={HEALTH_COLOR[p.state]} label={`${p.name} latency`} />
      </div>
    </>
  )

  const cls = cn('block w-full rounded-md border bg-surface p-3 text-left', selected ? 'border-accent ring-1 ring-accent' : 'border-line', onSelect && 'hover:bg-surface-2')
  return onSelect ? (
    <button type="button" onClick={() => onSelect(p)} aria-pressed={selected} className={cls}>{body}</button>
  ) : (
    <div className={cls}>{body}</div>
  )
}
