import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { fmtTime } from '@/lib/format'
import type { Tone } from './Badge'

export interface TimelineItem {
  key: string
  at: string
  title: string
  detail?: ReactNode
  tone?: Tone
}

const DOT: Record<Tone, string> = {
  ok: 'bg-ok',
  warn: 'bg-warn',
  err: 'bg-err',
  info: 'bg-accent',
  neutral: 'bg-fg-3',
}

export function Timeline({ items, withMs }: { items: TimelineItem[]; withMs?: boolean }) {
  return (
    <ol className="relative">
      {items.map((it, i) => (
        <li key={it.key} className="relative flex gap-3 pb-3 last:pb-0">
          {i < items.length - 1 && <span aria-hidden className="absolute bottom-0 left-[4px] top-3 w-px bg-line-strong" />}
          <span aria-hidden className={cn('relative z-10 mt-1 h-[9px] w-[9px] shrink-0 rounded-full ring-2 ring-surface', DOT[it.tone ?? 'neutral'])} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] font-medium text-fg">{it.title}</span>
              <time dateTime={it.at} className="mono shrink-0 text-[11px] text-fg-3">{fmtTime(it.at, withMs)}</time>
            </div>
            {it.detail && <div className="mt-0.5 text-[11.5px] leading-snug text-fg-2">{it.detail}</div>}
          </div>
        </li>
      ))}
    </ol>
  )
}
