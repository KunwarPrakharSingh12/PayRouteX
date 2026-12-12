import type { Incident, IncidentType, ProviderId, Severity } from '@/types'
import { PROVIDER_IDS } from '@/types'
import { iso, logEvent, pct } from './events'
import type { WindowMetrics } from './metrics'
import type { EngineState, ProviderRuntime } from './state'

const shares = (s: EngineState): Partial<Record<ProviderId, number>> =>
  Object.fromEntries(PROVIDER_IDS.map((id) => [id, s.providers[id].allocation]))

const incidentById = (s: EngineState, id: string | null) => (id ? s.incidents.find((i) => i.id === id) : undefined)

function classify(p: ProviderRuntime, m: WindowMetrics): IncidentType {
  if (m.timeoutRate > 0.1) return 'TIMEOUT_RATE'
  if (m.avgLatency / p.baseline.latencyMs > 2) return 'LATENCY_SPIKE'
  return 'HIGH_FAILURE_RATE'
}

const SUMMARY: Record<IncidentType, string> = {
  PROVIDER_OUTAGE: 'is not serving requests',
  HIGH_FAILURE_RATE: 'is returning errors above the allowed failure rate',
  LATENCY_SPIKE: 'is responding far slower than its baseline',
  TIMEOUT_RATE: 'is timing out on a significant share of requests',
  DEPENDENCY_FAILURE: 'is failing because of a dependency',
  OTHER: 'is behaving abnormally',
}

function openIncident(s: EngineState, p: ProviderRuntime, type: IncidentType, severity: Severity, reason: string) {
  s.counters.incident++
  const inc: Incident = {
    id: `INC-${2040 + s.counters.incident}`,
    provider: p.id,
    type,
    severity,
    state: 'OPEN',
    startedAt: iso(s.clock),
    resolvedAt: null,
    summary: `${p.name} ${SUMMARY[type]}.`,
    trigger: reason,
    automatedResponse: 'Awaiting routing response',
    actionTaken: 'Detected',
    trafficBefore: shares(s),
    trafficNow: shares(s),
    recoveryChecks: [
      { label: '8 consecutive health probes succeed', passed: false, at: null },
      { label: 'Traffic ramp reaches 100%', passed: false, at: null },
      { label: 'Health score above 0.88 for 6 consecutive checks', passed: false, at: null },
    ],
    timeline: [{ at: iso(s.clock), title: 'Detected', detail: reason, kind: 'DETECTION' }],
    resolution: null,
  }
  s.incidents.push(inc)
  p.incidentId = inc.id
  for (const a of s.anomalies) if (a.provider === p.id && a.state === 'ACTIVE') a.incidentId = inc.id
  logEvent(s, p.id, 'INCIDENT', severity === 'CRITICAL' ? 'ERROR' : 'WARN', `${inc.id} opened (${type}, ${severity}) for ${p.id}`)
  return inc
}

export function onProviderTransition(s: EngineState, p: ProviderRuntime, _from: string, to: string, reason: string, m: WindowMetrics) {
  let inc = incidentById(s, p.incidentId)
  const now = iso(s.clock)

  if (to === 'HEALTHY') {
    if (!inc) return
    const mark = (label: string) => {
      const c = inc!.recoveryChecks.find((x) => x.label.startsWith(label))
      if (c && !c.passed) Object.assign(c, { passed: true, at: now })
    }
    mark('8 consecutive')
    mark('Traffic ramp')
    mark('Health score')
    inc.state = 'RESOLVED'
    inc.resolvedAt = now
    inc.actionTaken = 'Recovered'
    inc.trafficNow = shares(s)
    inc.resolution = `${p.name} returned to HEALTHY (${reason}). Router re-admitted traffic gradually; no manual action required.`
    inc.timeline.push({ at: now, title: 'Resolved', detail: inc.resolution, kind: 'RESOLUTION' })
    p.incidentId = null
    logEvent(s, p.id, 'INCIDENT', 'OK', `${inc.id} resolved; ${p.id} is HEALTHY`)
    return
  }

  if (to === 'DEGRADED' && p.recovering) {
    if (!inc) return
    inc.state = 'RECOVERING'
    inc.actionTaken = 'Gradual re-admission'
    const c = inc.recoveryChecks[0]
    c.passed = true
    c.at = now
    inc.timeline.push({ at: now, title: 'Recovery checks passed', detail: reason, kind: 'RECOVERY' })
    return
  }

  if (to === 'DEGRADED') {
    const severity: Severity = p.healthScore < 0.6 ? 'HIGH' : 'MEDIUM'
    if (!inc) inc = openIncident(s, p, classify(p, m), severity, reason)
    else inc.timeline.push({ at: now, title: 'Provider degraded again', detail: reason, kind: 'STATE' })
    inc.timeline.push({ at: now, title: 'Provider marked DEGRADED', detail: 'Routing score penalty applied; traffic share is being reduced.', kind: 'STATE' })
    return
  }

  if (to === 'DOWN') {
    if (!inc) inc = openIncident(s, p, 'PROVIDER_OUTAGE', 'CRITICAL', reason)
    inc.type = 'PROVIDER_OUTAGE'
    inc.severity = 'CRITICAL'
    inc.state = 'OPEN'
    inc.summary = `${p.name} ${SUMMARY.PROVIDER_OUTAGE}.`
    inc.timeline.push({ at: now, title: 'Circuit opened', detail: `${p.name} marked DOWN and excluded from routing: ${reason}`, kind: 'STATE' })
    inc.recoveryChecks.forEach((c) => Object.assign(c, { passed: false, at: null }))
  }
}

/** Per-tick incident bookkeeping: traffic redistribution and recovery progress. */
export function updateIncidents(s: EngineState) {
  const now = iso(s.clock)
  for (const inc of s.incidents) {
    if (inc.state === 'RESOLVED') continue
    const p = s.providers[inc.provider]
    inc.trafficNow = shares(s)
    const before = inc.trafficBefore[inc.provider] ?? 0
    const nowShare = p.allocation

    if (inc.state === 'OPEN' && (p.state === 'DOWN' || nowShare < before * 0.8)) {
      inc.state = 'MITIGATING'
      const others = PROVIDER_IDS.filter((id) => id !== inc.provider)
        .map((id) => `${id} ${pct(s.providers[id].allocation)}`)
        .join(', ')
      inc.actionTaken = p.state === 'DOWN' ? 'Circuit opened · traffic redistributed' : 'Traffic share reduced'
      inc.automatedResponse =
        p.state === 'DOWN'
          ? `${p.id} excluded from routing; its traffic moved to ${others}.`
          : `Routing penalty reduced ${p.id} share from ${pct(before)} to ${pct(nowShare)}; remaining traffic on ${others}.`
      inc.timeline.push({ at: now, title: 'Automated response', detail: inc.automatedResponse, kind: 'ACTION' })
      logEvent(s, p.id, 'ROUTING', 'INFO', `Traffic shifted away from ${p.id}: ${pct(before)} → ${pct(nowShare)}`)
    }
    if (inc.state === 'RECOVERING') {
      const ramp = inc.recoveryChecks[1]
      if (!ramp.passed && p.ramp >= 1) {
        ramp.passed = true
        ramp.at = now
        inc.timeline.push({ at: now, title: 'Traffic fully re-admitted', detail: `${p.id} share is back to ${pct(nowShare)}`, kind: 'RECOVERY' })
      }
    }
  }
}
