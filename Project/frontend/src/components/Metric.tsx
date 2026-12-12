import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { type Tone, toneText } from './Badge'

interface MetricProps {
  label: string
  value: ReactNode
  unit?: string
  sub?: ReactNode
  tone?: Tone
  size?: 'md' | 'lg'
  title?: string
  className?: string
}

export function Metric({ label, value, unit, sub, tone = 'neutral', size = 'md', title, className }: MetricProps) {
  return (
    <div className={cn('min-w-0', className)} title={title}>
      <div className="eyebrow truncate">{label}</div>
      <div className={cn('mt-0.5 flex items-baseline gap-1 font-semibold leading-tight text-fg', size === 'lg' ? 'text-[22px]' : 'text-[16px]', tone !== 'neutral' && toneText[tone])}>
        <span className="truncate">{value}</span>
        {unit && <span className="text-[11px] font-medium text-fg-3">{unit}</span>}
      </div>
      {sub && <div className="mt-0.5 truncate text-[11px] text-fg-3">{sub}</div>}
    </div>
  )
}
