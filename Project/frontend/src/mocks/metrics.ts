import type { ProviderId } from '@/types'
import { METRIC_WINDOW_MS } from './catalog'
import { clamp, percentile } from './rng'
import type { Bucket, EngineState, ProviderRuntime } from './state'

/** Pseudo-samples of baseline behaviour blended into sparse windows so a few unlucky requests do not flip health. */
const PRIOR_WEIGHT = 10
const LATENCY_PRIOR_WEIGHT = 5
/** Window used to estimate current request rate for load. */
const ATTEMPT_WINDOW_SEC = 6

export interface WindowMetrics {
  samples: number
  successRate: number
  timeoutRate: number
  avgLatency: number
  p95Latency: number
}

/** Metrics over the live sliding window (real attempts plus synthetic health probes). */
export function windowMetrics(p: ProviderRuntime): WindowMetrics {
  const n = p.window.length
  const priorSr = p.baseline.successRate / 100
  const ok = p.window.filter((s) => s.ok).length
  const timeouts = p.window.filter((s) => s.timeout).length
  // Timeouts are tracked by their own rate; including their 3 s ceiling would let a single timeout skew latency.
  const lats = p.window.filter((s) => !s.timeout).map((s) => s.latency).sort((a, b) => a - b)
  const sum = lats.reduce((acc, v) => acc + v, 0)
  return {
    samples: n,
    successRate: (ok + PRIOR_WEIGHT * priorSr) / (n + PRIOR_WEIGHT),
    timeoutRate: n ? timeouts / n : 0,
    avgLatency: (sum + LATENCY_PRIOR_WEIGHT * p.baseline.latencyMs) / (lats.length + LATENCY_PRIOR_WEIGHT),
    p95Latency: lats.length ? percentile(lats, 0.95) : p.baseline.latencyMs * 2,
  }
}

export function pruneWindow(p: ProviderRuntime, now: number) {
  const cutoff = now - METRIC_WINDOW_MS
  let i = 0
  while (i < p.window.length && p.window[i].t < cutoff) i++
  if (i) p.window.splice(0, i)
  const attemptCutoff = now - ATTEMPT_WINDOW_SEC * 1000
  let j = 0
  while (j < p.recentAttempts.length && p.recentAttempts[j] < attemptCutoff) j++
  if (j) p.recentAttempts.splice(0, j)
}

/** 0..1 health score combining success rate, latency inflation and timeouts. */
export function computeHealth(p: ProviderRuntime, m: WindowMetrics): number {
  const srScore = clamp((m.successRate - 0.5) / 0.5)
  const latScore = clamp(1 - (m.avgLatency / p.baseline.latencyMs - 1) / 4)
  const toScore = 1 - clamp(m.timeoutRate * 3)
  return 0.5 * srScore + 0.3 * latScore + 0.2 * toScore
}

export function currentLoad(p: ProviderRuntime): number {
  const rps = p.recentAttempts.length / ATTEMPT_WINDOW_SEC
  return clamp(p.config.loadPct / 100 + rps / p.capacityRps, 0, 1.2)
}

/** Aggregate recent ticks into fixed-width points for a provider. */
export function providerSeries(s: EngineState, id: ProviderId, minutes: number, stepSec: number) {
  const ticks = s.buckets.slice(-minutes * 60)
  const out: {
    t: number; requests: number; successes: number; failures: number; timeouts: number
    avgLatencyMs: number; p95LatencyMs: number; trafficShare: number
  }[] = []
  for (let i = 0; i < ticks.length; i += stepSec) {
    const chunk = ticks.slice(i, i + stepSec)
    const lats: number[] = []
    let req = 0, ok = 0, fail = 0, to = 0, all = 0
    for (const b of chunk) {
      const pb = b.per[id]
      req += pb.req; ok += pb.ok; fail += pb.fail; to += pb.timeout
      lats.push(...pb.lats)
      all += Object.values(b.per).reduce((x, y) => x + y.req, 0)
    }
    lats.sort((a, b) => a - b)
    out.push({
      t: chunk[chunk.length - 1].t,
      requests: req,
      successes: ok,
      failures: fail,
      timeouts: to,
      avgLatencyMs: lats.length ? lats.reduce((x, y) => x + y, 0) / lats.length : 0,
      p95LatencyMs: percentile(lats, 0.95),
      trafficShare: all ? req / all : 0,
    })
  }
  return out
}

export const bucketsInWindow = (s: EngineState, minutes: number): Bucket[] => s.buckets.slice(-minutes * 60)
