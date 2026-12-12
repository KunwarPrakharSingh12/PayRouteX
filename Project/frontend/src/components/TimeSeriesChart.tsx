import { Area, Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtTime } from '@/lib/format'
import { EmptyState } from './states'

export interface ChartSeries {
  key: string
  label: string
  color: string
  kind: 'line' | 'area' | 'bar'
  axis?: 'left' | 'right'
  stackId?: string
  dashed?: boolean
  format?: (v: number) => string
}

interface Props<T extends { t: string }> {
  data: T[]
  series: ChartSeries[]
  height?: number
  leftFormat?: (v: number) => string
  rightFormat?: (v: number) => string
  leftDomain?: [number | 'auto', number | 'auto']
  ariaLabel: string
}

const AXIS_TICK = { fill: 'var(--fg-3)', fontSize: 10.5 }

interface TipPayload {
  dataKey?: string | number
  value?: number
}

function ChartTooltip({ active, payload, label, series }: { active?: boolean; payload?: TipPayload[]; label?: string; series: ChartSeries[] }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-sm border border-line-strong bg-surface px-2 py-1.5 text-[11.5px] shadow-md">
      <div className="mono mb-1 text-fg-3">{label ? fmtTime(label) : ''}</div>
      {series.map((s) => {
        const p = payload.find((x) => x.dataKey === s.key)
        if (!p || p.value === undefined) return null
        return (
          <div key={s.key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-fg-2">
              <span aria-hidden className="inline-block h-2 w-2 rounded-xs" style={{ background: s.color }} />
              {s.label}
            </span>
            <span className="font-semibold text-fg">{(s.format ?? String)(p.value)}</span>
          </div>
        )
      })}
    </div>
  )
}

export function Legend({ series }: { series: Pick<ChartSeries, 'key' | 'label' | 'color'>[] }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-fg-2">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2 w-2 rounded-xs" style={{ background: s.color }} />
          {s.label}
        </li>
      ))}
    </ul>
  )
}

export function TimeSeriesChart<T extends { t: string }>({ data, series, height = 220, leftFormat, rightFormat, leftDomain, ariaLabel }: Props<T>) {
  if (data.length < 2) return <EmptyState title="Not enough data points yet" hint="The chart fills in as metrics arrive." />
  const hasRight = series.some((s) => s.axis === 'right')
  return (
    <div role="img" aria-label={ariaLabel} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 6, right: hasRight ? 0 : 6, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="t" tickFormatter={(v: string) => fmtTime(v).slice(0, 5)} tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: 'var(--line)' }} minTickGap={36} />
          <YAxis yAxisId="left" tick={AXIS_TICK} tickLine={false} axisLine={false} width={44} tickFormatter={leftFormat} domain={leftDomain} />
          {hasRight && <YAxis yAxisId="right" orientation="right" tick={AXIS_TICK} tickLine={false} axisLine={false} width={48} tickFormatter={rightFormat} />}
          <Tooltip content={<ChartTooltip series={series} />} cursor={{ stroke: 'var(--line-strong)' }} isAnimationActive={false} />
          {series.map((s) => {
            const yAxisId = s.axis ?? 'left'
            if (s.kind === 'bar') return <Bar key={s.key} dataKey={s.key} yAxisId={yAxisId} stackId={s.stackId} fill={s.color} isAnimationActive={false} maxBarSize={14} />
            if (s.kind === 'area') {
              return <Area key={s.key} dataKey={s.key} yAxisId={yAxisId} stackId={s.stackId} stroke={s.color} fill={s.color} fillOpacity={0.22} strokeWidth={1.5} dot={false} isAnimationActive={false} type="monotone" />
            }
            return <Line key={s.key} dataKey={s.key} yAxisId={yAxisId} stroke={s.color} strokeWidth={1.75} strokeDasharray={s.dashed ? '4 3' : undefined} dot={false} isAnimationActive={false} type="monotone" />
          })}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
