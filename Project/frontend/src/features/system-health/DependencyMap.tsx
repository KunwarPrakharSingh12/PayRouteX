import { StatusBadge } from '@/components/Badge'
import type { ServiceHealth, ServiceStatus } from '@/types'

const STROKE: Record<ServiceStatus, string> = { UP: 'var(--ok)', DEGRADED: 'var(--warn)', DOWN: 'var(--err)' }

const NODE_W = 150
const NODE_H = 38
const COL_GAP = 60
const ROW_GAP = 14

/** Layer = longest dependency chain below the service, so dependents sit left of what they need. */
function layerOf(id: string, byId: Map<string, ServiceHealth>, memo = new Map<string, number>()): number {
  const known = memo.get(id)
  if (known !== undefined) return known
  const deps = byId.get(id)?.dependsOn ?? []
  const layer = deps.length ? 1 + Math.max(...deps.map((d) => layerOf(d, byId, memo))) : 0
  memo.set(id, layer)
  return layer
}

export function DependencyMap({ services }: { services: ServiceHealth[] }) {
  const byId = new Map(services.map((s) => [s.id, s]))
  const layers = new Map<number, ServiceHealth[]>()
  for (const s of services) {
    const l = layerOf(s.id, byId)
    layers.set(l, [...(layers.get(l) ?? []), s])
  }
  const maxLayer = Math.max(...layers.keys())
  const maxRows = Math.max(...[...layers.values()].map((v) => v.length))
  const width = (maxLayer + 1) * NODE_W + maxLayer * COL_GAP
  const height = maxRows * NODE_H + (maxRows - 1) * ROW_GAP

  // Dependents on the left: highest layer is leftmost.
  const pos = new Map<string, { x: number; y: number }>()
  for (const [l, items] of layers) {
    const colX = (maxLayer - l) * (NODE_W + COL_GAP)
    const offset = (height - (items.length * NODE_H + (items.length - 1) * ROW_GAP)) / 2
    items.forEach((s, i) => pos.set(s.id, { x: colX, y: offset + i * (NODE_H + ROW_GAP) }))
  }

  return (
    <div className="scroll-thin overflow-x-auto">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Dependency map: ${services.map((s) => `${s.name} ${s.status}${s.dependsOn.length ? ` depends on ${s.dependsOn.map((d) => byId.get(d)?.name).join(', ')}` : ''}`).join('; ')}`} className="mx-auto block">
        <defs>
          <marker id="dep-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L8 4L0 8z" fill="var(--fg-3)" />
          </marker>
        </defs>
        {services.flatMap((s) =>
          s.dependsOn.map((d) => {
            const a = pos.get(s.id)
            const b = pos.get(d)
            if (!a || !b) return null
            const x1 = a.x + NODE_W
            const y1 = a.y + NODE_H / 2
            const x2 = b.x
            const y2 = b.y + NODE_H / 2
            const mid = (x1 + x2) / 2
            return <path key={`${s.id}-${d}`} d={`M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2 - 2} ${y2}`} fill="none" stroke="var(--line-strong)" strokeWidth="1.25" markerEnd="url(#dep-arrow)" />
          }),
        )}
        {services.map((s) => {
          const p = pos.get(s.id)!
          return (
            <g key={s.id} transform={`translate(${p.x} ${p.y})`}>
              <rect width={NODE_W} height={NODE_H} rx="3" fill="var(--surface)" stroke="var(--line-strong)" />
              <rect width="3" height={NODE_H} fill={STROKE[s.status]} />
              <text x="11" y="16" fontSize="11.5" fontWeight="600" fill="var(--fg)">{s.name.length > 20 ? `${s.name.slice(0, 19)}…` : s.name}</text>
              <text x="11" y="30" fontSize="10" fill="var(--fg-3)">{s.status}{s.status !== 'UP' ? ' ▲' : ''}</text>
            </g>
          )
        })}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-3 text-[11px] text-fg-3">
        {(['UP', 'DEGRADED', 'DOWN'] as const).map((s) => <li key={s}><StatusBadge status={s} /></li>)}
      </ul>
    </div>
  )
}
