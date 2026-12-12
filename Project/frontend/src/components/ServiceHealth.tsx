import { cn } from '@/lib/cn'
import { fmtPct } from '@/lib/format'
import type { ServiceHealth as ServiceHealthModel } from '@/types'
import { StatusBadge, statusTone, toneText } from './Badge'

/** Compact one-line-per-service list for the overview. */
export function ServiceHealthList({ services }: { services: ServiceHealthModel[] }) {
  return (
    <ul>
      {services.map((s) => (
        <li key={s.id} className="flex items-center justify-between gap-3 border-b border-line px-3 py-1.5 text-[12px] last:border-b-0">
          <span className="min-w-0 truncate text-fg">{s.name}</span>
          <span className="flex shrink-0 items-center gap-3">
            <span className="hidden text-fg-3 sm:inline">{s.latencyMs < 10 ? s.latencyMs.toFixed(1) : Math.round(s.latencyMs)} ms</span>
            <StatusBadge status={s.status} />
          </span>
        </li>
      ))}
    </ul>
  )
}

export function ServiceHealthRow({ service: s }: { service: ServiceHealthModel }) {
  return (
    <div className={cn('grid grid-cols-2 gap-x-4 gap-y-2 border-b border-line px-3 py-2.5 text-[12px] last:border-b-0 md:grid-cols-[1.4fr_0.8fr_repeat(4,1fr)] md:items-center')}>
      <div className="col-span-2 min-w-0 md:col-span-1">
        <div className="font-medium text-fg">{s.name}</div>
        {s.note && <div className={cn('text-[11px]', toneText[statusTone(s.status)])}>{s.note}</div>}
      </div>
      <div><StatusBadge status={s.status} /></div>
      <Cell label="Uptime" value={`${s.uptimePct.toFixed(2)}%`} />
      <Cell label="Latency" value={`${s.latencyMs < 10 ? s.latencyMs.toFixed(1) : Math.round(s.latencyMs)} ms`} />
      <Cell label="Request rate" value={`${s.requestRate.toFixed(1)}/s`} />
      <Cell label="Error rate" value={fmtPct(s.errorRate, 1)} tone={s.errorRate > 0.1 ? 'err' : s.errorRate > 0.03 ? 'warn' : 'neutral'} />
    </div>
  )
}

function Cell({ label, value, tone = 'neutral' }: { label: string; value: string; tone?: 'neutral' | 'warn' | 'err' }) {
  return (
    <div>
      <div className="eyebrow md:hidden">{label}</div>
      <div className={cn('font-semibold text-fg', tone !== 'neutral' && toneText[tone])}>{value}</div>
    </div>
  )
}
