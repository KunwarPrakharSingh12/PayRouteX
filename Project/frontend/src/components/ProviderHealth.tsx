import { cn } from '@/lib/cn'
import { HEALTH_COLOR, PROVIDER_COLOR } from '@/lib/providers'
import type { HealthState, ProviderId } from '@/types'
import { StatusBadge } from './Badge'

/** Provider identity: colour key plus label so series are distinguishable without colour. */
export function ProviderTag({ id, name }: { id: ProviderId; name?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="inline-block h-2 w-2 rounded-xs" style={{ background: PROVIDER_COLOR[id] }} />
      <span className="mono text-[11.5px] font-medium text-fg">{id}</span>
      {name && <span className="text-fg-3">{name}</span>}
    </span>
  )
}

export function ProviderHealth({ state, score, recovering }: { state: HealthState; score?: number; recovering?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <StatusBadge status={state} label={recovering ? 'Recovering' : undefined} />
      {score !== undefined && (
        <span className="inline-flex items-center gap-1.5" title={`Health score ${score.toFixed(2)}`}>
          <span aria-hidden className="h-1 w-8 overflow-hidden rounded-full bg-surface-3">
            <span className="block h-full rounded-full" style={{ width: `${Math.round(score * 100)}%`, background: HEALTH_COLOR[state] }} />
          </span>
          <span className="text-[11px] text-fg-2">{score.toFixed(2)}</span>
        </span>
      )}
    </span>
  )
}

export function Bar({ value, color, label, className }: { value: number; color: string; label: string; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className={cn('h-1.5 overflow-hidden rounded-full bg-surface-3', className)}>
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}
