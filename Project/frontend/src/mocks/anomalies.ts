import type { Anomaly, AnomalyMetric, Severity } from '@/types'
import { PROVIDER_IDS } from '@/types'
import { iso, logEvent, pct } from './events'
import { windowMetrics } from './metrics'
import type { Bucket, EngineState, ProviderRuntime } from './state'

const OPEN_AFTER_TICKS = 3
const CLOSE_AFTER_TICKS = 6
const MIN_SAMPLES = 8
const RECENT_TICKS = 10

interface Reading {
  metric: AnomalyMetric
  unit: Anomaly['unit']
  observed: number
  baseline: number
  breach: boolean
  /** Severity ratio (>=1 when breaching). */
  ratio: number
}

const METRIC_LABEL: Record<AnomalyMetric, string> = {
  AVG_LATENCY: 'Average latency',
  P95_LATENCY: 'p95 latency',
  FAILURE_RATE: 'Failure rate',
  TIMEOUT_RATE: 'Timeout rate',
  REQUEST_VOLUME: 'Request volume',
  PROVIDER_ERRORS: 'Provider error (rate-limit) share',
}

function severityOf(ratio: number): Severity {
  if (ratio >= 6) return 'CRITICAL'
  if (ratio >= 3) return 'HIGH'
  if (ratio >= 1.6) return 'MEDIUM'
  return 'LOW'
}

function readings(p: ProviderRuntime, recent: Bucket[]): Reading[] {
  const m = windowMetrics(p)
  const out: Reading[] = []
  const base = p.baseline
  if (m.samples >= MIN_SAMPLES) {
    out.push({ metric: 'AVG_LATENCY', unit: 'ms', observed: m.avgLatency, baseline: base.latencyMs, breach: m.avgLatency > 2 * base.latencyMs, ratio: m.avgLatency / (2 * base.latencyMs) })
    const p95Base = base.latencyMs * 2.2
    out.push({ metric: 'P95_LATENCY', unit: 'ms', observed: m.p95Latency, baseline: p95Base, breach: m.p95Latency > 2 * p95Base, ratio: m.p95Latency / (2 * p95Base) })
    const failBase = 100 - base.successRate
    const fail = (1 - m.successRate) * 100
    const failThr = Math.max(10, 5 * failBase)
    out.push({ metric: 'FAILURE_RATE', unit: '%', observed: fail, baseline: failBase, breach: fail > failThr, ratio: fail / failThr })
    const to = m.timeoutRate * 100
    out.push({ metric: 'TIMEOUT_RATE', unit: '%', observed: to, baseline: base.timeoutRate, breach: to > 5, ratio: to / 5 })
  }
  const attempts = recent.reduce((a, b) => a + b.per[p.id].req, 0)
  const total = recent.reduce((a, b) => a + PROVIDER_IDS.reduce((x, id) => x + b.per[id].req, 0), 0)
  const expected = total / PROVIDER_IDS.length / RECENT_TICKS
  const rps = attempts / RECENT_TICKS
  if (expected >= 0.5) {
    out.push({ metric: 'REQUEST_VOLUME', unit: 'req/s', observed: rps, baseline: expected, breach: rps < 0.25 * expected, ratio: p.state === 'DOWN' ? 6 : 3 })
  }
  const limited = recent.reduce((a, b) => a + b.per[p.id].rateLimited, 0)
  if (attempts >= 5) {
    const share = (limited / attempts) * 100
    out.push({ metric: 'PROVIDER_ERRORS', unit: '%', observed: share, baseline: 0, breach: share > 10, ratio: share / 10 })
  }
  return out
}

function respond(p: ProviderRuntime, a: Anomaly): { text: string; reacted: boolean } {
  if (p.state === 'DOWN') return { text: 'Circuit open: provider excluded from routing; traffic redistributed to healthy providers.', reacted: true }
  if (p.recovering) return { text: `Gradual re-admission in progress (${pct(p.ramp)} of traffic restored).`, reacted: true }
  if (p.state === 'DEGRADED') return { text: `Routing penalty applied; provider traffic share reduced to ${pct(p.allocation)}.`, reacted: true }
  if (p.allocation < 0.25 && a.metric !== 'REQUEST_VOLUME') return { text: `Score reduction lowered traffic share to ${pct(p.allocation)}; provider state unchanged.`, reacted: true }
  return { text: 'Recorded. Routing score is recalculating; no state change yet.', reacted: false }
}

export function detectAnomalies(s: EngineState) {
  const recent = s.buckets.slice(-RECENT_TICKS)
  for (const id of PROVIDER_IDS) {
    const p = s.providers[id]
    for (const r of readings(p, recent)) {
      const counter = p.breaches[r.metric]
      const active = s.anomalies.find((a) => a.provider === id && a.metric === r.metric && a.state === 'ACTIVE')
      if (r.breach) {
        counter.breach++
        counter.clear = 0
        if (!active && counter.breach >= OPEN_AFTER_TICKS) {
          s.counters.anomaly++
          const a: Anomaly = {
            id: `ANM-${5100 + s.counters.anomaly}`, provider: id, metric: r.metric, observed: r.observed, baseline: r.baseline,
            unit: r.unit, severity: severityOf(r.ratio), detectedAt: iso(s.clock), resolvedAt: null, state: 'ACTIVE',
            summary: '', systemResponse: '', selfHealingReacted: false, incidentId: p.incidentId,
          }
          s.anomalies.push(a)
          logEvent(s, id, 'ANOMALY', 'WARN', `${a.id}: ${METRIC_LABEL[r.metric]} on ${id} is ${describe(a)}`)
        } else if (active) {
          const worse = r.metric === 'REQUEST_VOLUME' ? r.observed < active.observed : r.observed > active.observed
          if (worse) active.observed = r.observed
          active.severity = maxSeverity(active.severity, severityOf(r.ratio))
        }
      } else {
        counter.breach = 0
        if (active) {
          counter.clear++
          if (counter.clear >= CLOSE_AFTER_TICKS) {
            active.state = 'RESOLVED'
            active.resolvedAt = iso(s.clock)
            active.systemResponse = 'Metric returned to baseline range; anomaly closed.'
            counter.clear = 0
            logEvent(s, id, 'ANOMALY', 'OK', `${active.id} resolved: ${METRIC_LABEL[r.metric]} on ${id} back within baseline`)
          }
        }
      }
    }
  }
  for (const a of s.anomalies) {
    if (a.state !== 'ACTIVE') continue
    const p = s.providers[a.provider]
    const resp = respond(p, a)
    a.systemResponse = resp.text
    a.selfHealingReacted = a.selfHealingReacted || resp.reacted
    a.summary = `${METRIC_LABEL[a.metric]} on ${a.provider} is ${describe(a)}.`
    if (!a.incidentId && p.incidentId) a.incidentId = p.incidentId
  }
}

const ORDER: Severity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const maxSeverity = (a: Severity, b: Severity) => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b)

function describe(a: Anomaly): string {
  const f = (n: number) => (a.unit === 'ms' ? `${Math.round(n)} ms` : a.unit === '%' ? `${n.toFixed(1)}%` : `${n.toFixed(1)} req/s`)
  return `${f(a.observed)} against a baseline of ${f(a.baseline)}`
}
