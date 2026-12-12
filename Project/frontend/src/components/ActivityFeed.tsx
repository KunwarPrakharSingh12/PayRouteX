import { cn } from '@/lib/cn'
import { fmtTime, humanize } from '@/lib/format'
import { useNow } from '@/lib/useNow'
import type { SimulationEvent } from '@/types'
import { EmptyState } from './states'

const SEVERITY_BORDER: Record<SimulationEvent['severity'], string> = {
  INFO: 'border-l-line-strong',
  OK: 'border-l-ok',
  WARN: 'border-l-warn',
  ERROR: 'border-l-err',
}

/** Events newer than this get a brief highlight. */
const FRESH_MS = 2500

const SEVERITY_LABEL: Record<SimulationEvent['severity'], string> = { INFO: 'Info', OK: 'Resolved', WARN: 'Warning', ERROR: 'Error' }

export function ActivityFeed({ events, maxHeight = 420 }: { events: SimulationEvent[]; maxHeight?: number }) {
  const now = useNow()

  if (!events.length) return <EmptyState title="No activity yet" hint="Events appear here as providers change state or you inject faults." />
  return (
    <ul className="scroll-thin overflow-y-auto" style={{ maxHeight }} aria-label="Activity stream" aria-live="polite">
      {events.map((e) => (
        <li key={e.id} className={cn('flex gap-2 border-b border-l-2 border-line px-3 py-1.5 text-[12px] last:border-b-0', SEVERITY_BORDER[e.severity], now - new Date(e.at).getTime() < FRESH_MS && 'row-new')}>
          <time dateTime={e.at} className="mono shrink-0 pt-px text-[11px] text-fg-3">{fmtTime(e.at)}</time>
          <div className="min-w-0 flex-1">
            <span className="mr-1.5 text-[10px] font-semibold uppercase tracking-wide text-fg-3">{humanize(e.kind)}</span>
            <span className="sr-only">{SEVERITY_LABEL[e.severity]}: </span>
            <span className="text-fg">{e.message}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}
