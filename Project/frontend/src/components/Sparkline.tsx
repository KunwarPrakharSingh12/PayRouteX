interface SparklineProps {
  values: number[]
  width?: number
  height?: number
  color?: string
  label: string
}

/** Minimal trend line for dense tables and cards. */
export function Sparkline({ values, width = 96, height = 26, color = 'var(--fg-3)', label }: SparklineProps) {
  if (values.length < 2) return <div style={{ width, height }} aria-label={`${label}: no data`} />
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * (width - 2) + 1).toFixed(1)},${(height - 2 - ((v - min) / span) * (height - 4) + 1).toFixed(1)}`)
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label} trend`}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
