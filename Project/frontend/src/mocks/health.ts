import type { HealthState } from '@/types'
import { simulateAttempt } from './payments'
import { logEvent, pct } from './events'
import { computeHealth, pruneWindow, windowMetrics, type WindowMetrics } from './metrics'
import { onProviderTransition } from './incidents'
import type { EngineState, ProviderRuntime } from './state'

const PROBES_PER_TICK = 2
/** A probe only counts as healthy when it is both successful and fast. */
const PROBE_MAX_LATENCY_MS = 1500
const RAMP_STEP = 0.05
const RAMP_MILESTONES = [0.25, 0.5, 0.75, 1]
const DEGRADE_BELOW = 0.8
const DEGRADE_AFTER_TICKS = 3
const TRIP_BELOW = 0.42
const TRIP_SUCCESS_BELOW = 0.4
const RECOVER_ABOVE = 0.88
const BREAKER_CONSECUTIVE_FAILURES = 6
const PROBES_TO_RECOVER = 8

function describeCause(p: ProviderRuntime, m: WindowMetrics): string {
  const latRatio = m.avgLatency / p.baseline.latencyMs
  if (m.timeoutRate > 0.1) return `timeout rate ${pct(m.timeoutRate, 1)}`
  if (latRatio > 2) return `average latency ${Math.round(m.avgLatency)} ms (baseline ${p.baseline.latencyMs} ms)`
  return `success rate ${pct(m.successRate, 1)} (baseline ${p.baseline.successRate.toFixed(1)}%)`
}

function transition(s: EngineState, p: ProviderRuntime, to: HealthState, reason: string, m: WindowMetrics) {
  const from = p.state
  if (from === to) return
  p.state = to
  p.transitions.push({ from, to, at: new Date(s.clock).toISOString(), reason })
  if (p.transitions.length > 50) p.transitions.shift()
  p.lowHealthTicks = 0
  p.highHealthTicks = 0
  if (to === 'DOWN') {
    p.window = []
    p.probeStreak = 0
    p.recovering = false
    p.ramp = 0
  }
  logEvent(s, p.id, 'HEALTH', to === 'HEALTHY' ? 'OK' : to === 'DEGRADED' ? 'WARN' : 'ERROR', `${p.id} ${from} → ${to}: ${reason}`)
  onProviderTransition(s, p, from, to, reason, m)
}

function beginRecovery(s: EngineState, p: ProviderRuntime) {
  p.window = []
  p.healthScore = 0.7
  p.recovering = true
  p.ramp = 0.1
  p.lastRampMilestone = 0
  const m = windowMetrics(p)
  transition(s, p, 'DEGRADED', `${PROBES_TO_RECOVER} consecutive health probes passed; re-admitting traffic gradually`, m)
  logEvent(s, p.id, 'RECOVERY', 'INFO', `${p.id} recovery checks passed; traffic ramp started at 10%`)
}

/** Per-tick health evaluation and circuit-breaker state machine for one provider. */
export function evaluateProvider(s: EngineState, p: ProviderRuntime) {
  pruneWindow(p, s.clock)

  if (p.state !== 'HEALTHY') {
    for (let i = 0; i < PROBES_PER_TICK; i++) {
      const o = simulateAttempt(p, 0)
      const ok = o.status === 'SUCCESS' && o.latencyMs < PROBE_MAX_LATENCY_MS
      p.window.push({ t: s.clock, ok: o.status === 'SUCCESS', timeout: o.status === 'TIMEOUT', latency: o.latencyMs })
      p.probeStreak = ok ? p.probeStreak + 1 : 0
      p.consecutiveFailures = o.status === 'SUCCESS' ? 0 : p.consecutiveFailures + 1
    }
  }

  const m = windowMetrics(p)
  if (m.samples >= 3) p.healthScore = 0.6 * p.healthScore + 0.4 * computeHealth(p, m)
  const trip = p.healthScore < TRIP_BELOW || m.successRate < TRIP_SUCCESS_BELOW

  switch (p.state) {
    case 'HEALTHY': {
      if (p.consecutiveFailures >= BREAKER_CONSECUTIVE_FAILURES) {
        transition(s, p, 'DOWN', `circuit breaker opened after ${p.consecutiveFailures} consecutive failures`, m)
      } else if (p.healthScore < DEGRADE_BELOW) {
        p.lowHealthTicks++
        if (p.lowHealthTicks >= DEGRADE_AFTER_TICKS) transition(s, p, 'DEGRADED', `health score ${p.healthScore.toFixed(2)} below ${DEGRADE_BELOW}; ${describeCause(p, m)}`, m)
      } else p.lowHealthTicks = 0
      break
    }
    case 'DEGRADED': {
      if (p.recovering) {
        p.ramp = Math.min(1, p.ramp + RAMP_STEP)
        for (const ms of RAMP_MILESTONES) {
          if (p.ramp >= ms && p.lastRampMilestone < ms) {
            p.lastRampMilestone = ms
            logEvent(s, p.id, 'RECOVERY', 'INFO', `${p.id} traffic ramp at ${pct(ms)}`)
          }
        }
        if (p.ramp >= 1) {
          p.recovering = false
          logEvent(s, p.id, 'RECOVERY', 'INFO', `${p.id} traffic fully re-admitted; verifying stability`)
        }
      }
      if (trip || p.consecutiveFailures >= BREAKER_CONSECUTIVE_FAILURES + 2) {
        p.lowHealthTicks++
        if (p.lowHealthTicks >= 3) {
          transition(s, p, 'DOWN', p.recovering ? `recovery failed: ${describeCause(p, m)}` : `circuit breaker opened: ${describeCause(p, m)}`, m)
        }
      } else {
        p.lowHealthTicks = 0
        if (!p.recovering && p.healthScore > RECOVER_ABOVE) {
          p.highHealthTicks++
          if (p.highHealthTicks >= 6) transition(s, p, 'HEALTHY', `health score ${p.healthScore.toFixed(2)} sustained above ${RECOVER_ABOVE}`, m)
        } else p.highHealthTicks = 0
      }
      break
    }
    case 'DOWN': {
      if (!p.config.outage && p.probeStreak >= PROBES_TO_RECOVER && m.samples >= 20 && m.successRate >= 0.9) beginRecovery(s, p)
      break
    }
  }
}
