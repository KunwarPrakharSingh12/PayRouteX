import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { humanize } from '@/lib/format'
import type { Severity } from '@/types'

export type Tone = 'ok' | 'warn' | 'err' | 'info' | 'neutral'

const TONE_CLASS: Record<Tone, string> = {
  ok: 'bg-ok-bg text-ok',
  warn: 'bg-warn-bg text-warn',
  err: 'bg-err-bg text-err',
  info: 'bg-accent-bg text-accent',
  neutral: 'bg-surface-3 text-fg-2',
}

/** Shape glyphs so state is never communicated by colour alone. */
const TONE_GLYPH: Record<Tone, string> = { ok: '●', warn: '▲', err: '■', info: '◆', neutral: '○' }

export const toneText: Record<Tone, string> = {
  ok: 'text-ok',
  warn: 'text-warn',
  err: 'text-err',
  info: 'text-accent',
  neutral: 'text-fg-2',
}

export function Badge({ tone = 'neutral', children, className, title }: { tone?: Tone; children: ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-xs px-1.5 py-px text-[10.5px] font-semibold uppercase tracking-wide', TONE_CLASS[tone], className)}
    >
      <span aria-hidden className="text-[7px] leading-none">{TONE_GLYPH[tone]}</span>
      {children}
    </span>
  )
}

const STATUS_TONE: Record<string, Tone> = {
  HEALTHY: 'ok', UP: 'ok', SUCCESS: 'ok', RESOLVED: 'ok', OK: 'ok',
  DEGRADED: 'warn', FALLBACK: 'warn', MITIGATING: 'warn', RECOVERING: 'warn', ACTIVE: 'warn', RATE_LIMITED: 'warn',
  DOWN: 'err', FAILED: 'err', TIMEOUT: 'err', OPEN: 'err',
  PROCESSING: 'info',
}

export const statusTone = (status: string): Tone => STATUS_TONE[status] ?? 'neutral'

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge tone={statusTone(status)}>{label ?? humanize(status)}</Badge>
}

const SEVERITY_TONE: Record<Severity, Tone> = { LOW: 'neutral', MEDIUM: 'warn', HIGH: 'err', CRITICAL: 'err' }

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <Badge tone={SEVERITY_TONE[severity]} className={severity === 'CRITICAL' ? 'bg-err text-white' : undefined}>
      {severity}
    </Badge>
  )
}
