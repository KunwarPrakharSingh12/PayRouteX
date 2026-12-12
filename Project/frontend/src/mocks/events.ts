import type { ProviderId, SimulationEvent } from '@/types'
import type { EngineState } from './state'

const MAX_EVENTS = 400

export function logEvent(
  s: EngineState,
  provider: ProviderId | null,
  kind: SimulationEvent['kind'],
  severity: SimulationEvent['severity'],
  message: string,
) {
  s.counters.event++
  s.events.push({ id: `EVT-${s.counters.event}`, at: new Date(s.clock).toISOString(), provider, kind, severity, message })
  if (s.events.length > MAX_EVENTS) s.events.splice(0, s.events.length - MAX_EVENTS)
}

export const iso = (ms: number) => new Date(ms).toISOString()
export const pct = (ratio: number, digits = 0) => `${(ratio * 100).toFixed(digits)}%`
