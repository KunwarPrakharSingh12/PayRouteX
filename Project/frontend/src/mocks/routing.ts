import type { ProviderId, RoutingScoreRow } from '@/types'
import { PROVIDER_IDS } from '@/types'
import { clamp } from './rng'
import { currentLoad, windowMetrics } from './metrics'
import type { EngineState } from './state'

/** Sharpness of the score-to-traffic mapping: higher concentrates traffic on the top provider. */
const SHARE_EXPONENT = 6

export function scoreProviders(s: EngineState): RoutingScoreRow[] {
  const w = s.weights
  const rows: RoutingScoreRow[] = PROVIDER_IDS.map((id) => {
    const p = s.providers[id]
    const m = windowMetrics(p)
    const load = currentLoad(p)
    const successScore = m.successRate
    const latencyScore = clamp(1 - m.avgLatency / 2000)
    const loadScore = clamp(1 - load)
    let finalScore = w.success * successScore + w.latency * latencyScore + w.health * p.healthScore + w.load * loadScore
    if (p.state === 'DEGRADED') finalScore *= w.degradedPenalty
    const eligible = p.state !== 'DOWN'
    return {
      provider: id,
      eligible,
      exclusionReason: eligible ? null : 'Circuit open: provider is DOWN',
      successScore,
      latencyScore,
      healthScore: p.healthScore,
      loadScore,
      finalScore,
      trafficShare: 0,
    }
  })
  const weights = rows.map((r) => {
    if (!r.eligible) return 0
    const ramp = s.providers[r.provider].recovering ? s.providers[r.provider].ramp : 1
    return Math.pow(r.finalScore, SHARE_EXPONENT) * ramp
  })
  const total = weights.reduce((a, b) => a + b, 0)
  rows.forEach((r, i) => {
    r.trafficShare = total ? weights[i] / total : 0
  })
  return rows
}

export const preferredProvider = (rows: RoutingScoreRow[]): ProviderId | null =>
  rows.filter((r) => r.eligible).sort((a, b) => b.finalScore - a.finalScore)[0]?.provider ?? null

/** Sample a provider according to traffic shares, optionally skipping providers already tried. */
export function selectProvider(rows: RoutingScoreRow[], exclude: ProviderId[]): RoutingScoreRow | null {
  const pool = rows.filter((r) => r.eligible && !exclude.includes(r.provider))
  if (!pool.length) return null
  const total = pool.reduce((a, r) => a + r.trafficShare, 0)
  if (total <= 0) return pool.sort((a, b) => b.finalScore - a.finalScore)[0]
  let x = Math.random() * total
  for (const r of pool) {
    x -= r.trafficShare
    if (x <= 0) return r
  }
  return pool[pool.length - 1]
}

export function selectionReason(rows: RoutingScoreRow[], chosen: RoutingScoreRow | null, retry: boolean): string {
  if (!chosen) return 'No eligible provider: every provider circuit is open'
  const excluded = rows.filter((r) => !r.eligible).map((r) => r.provider)
  const parts = [`${chosen.provider} scored ${chosen.finalScore.toFixed(3)} with ${(chosen.trafficShare * 100).toFixed(0)}% traffic allocation`]
  if (retry) parts.unshift('Fallback after failed attempt')
  if (excluded.length) parts.push(`${excluded.join(', ')} excluded (DOWN)`)
  return parts.join('; ')
}
