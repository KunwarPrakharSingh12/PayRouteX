import { Check, Circle, CircleDot, Minus } from 'lucide-react'
import { cn } from '@/lib/cn'
import { fmtTime } from '@/lib/format'
import type { Anomaly, Incident, Provider } from '@/types'

type StepState = 'done' | 'active' | 'pending' | 'skipped'

interface Step {
  label: string
  detail: string
  state: StepState
  at?: string
}

const findEntry = (i: Incident | undefined, title: string) => i?.timeline.find((t) => t.title === title)

/**
 * Derives the self-healing sequence for a provider from its latest incident,
 * linked anomalies and current state, so every step reflects real recorded state.
 */
export function buildChain(provider: Provider, incident: Incident | undefined, anomalies: Anomaly[]): Step[] {
  const faulted = JSON.stringify(provider.config) !== JSON.stringify(provider.baseline)
  const degraded = findEntry(incident, 'Provider marked DEGRADED')
  const response = findEntry(incident, 'Automated response')
  const down = findEntry(incident, 'Circuit opened')
  const recovery = findEntry(incident, 'Recovery checks passed')
  const readmitted = findEntry(incident, 'Traffic fully re-admitted')
  const anomaly = anomalies.find((a) => incident && a.incidentId === incident.id)
  const resolved = incident?.state === 'RESOLVED'

  const raw: { label: string; detail: string; at?: string; done: boolean }[] = [
    { label: 'Fault injected', detail: faulted ? 'Sandbox configuration deviates from baseline' : 'Sandbox at baseline behaviour', at: undefined, done: faulted || !!incident },
    { label: 'Health score falls', detail: `Current score ${provider.healthScore.toFixed(2)}`, at: incident?.startedAt, done: !!incident },
    { label: 'Provider marked DEGRADED', detail: 'Routing penalty applied', at: degraded?.at, done: !!degraded },
    { label: 'Traffic share reduced', detail: `Current share ${(provider.trafficShare * 100).toFixed(0)}%`, at: response?.at, done: !!response },
    { label: 'Anomaly detected', detail: anomaly ? anomaly.id : 'Metric breach not yet confirmed', at: anomaly?.detectedAt, done: !!anomaly },
    { label: 'Incident created', detail: incident ? incident.id : 'No incident open', at: incident?.startedAt, done: !!incident },
    { label: 'Provider marked DOWN', detail: 'Circuit opened; traffic redistributed', at: down?.at, done: !!down },
    { label: 'Recovery checks pass', detail: 'Probes succeed against the provider', at: recovery?.at, done: !!recovery },
    { label: 'Traffic re-admitted gradually', detail: provider.recovering ? `Ramp at ${(provider.recoveryProgress * 100).toFixed(0)}%` : 'Ramp 10% → 100%', at: readmitted?.at, done: !!readmitted },
    { label: 'Provider stabilised', detail: resolved ? 'Incident resolved' : 'Awaiting sustained health', at: incident?.resolvedAt ?? undefined, done: resolved },
  ]

  const lastDone = raw.reduce((acc, s, i) => (s.done ? i : acc), -1)
  let activeAssigned = false
  return raw.map((s, i) => {
    let state: StepState
    if (s.done) state = 'done'
    else if (i < lastDone) state = 'skipped'
    else if (!activeAssigned && incident && !resolved) {
      state = 'active'
      activeAssigned = true
    } else state = 'pending'
    return { label: s.label, detail: s.detail, at: s.at, state }
  })
}

const ICON = {
  done: <Check size={13} className="text-ok" aria-hidden />,
  active: <CircleDot size={13} className="anim-pulse text-accent" aria-hidden />,
  pending: <Circle size={13} className="text-fg-3" aria-hidden />,
  skipped: <Minus size={13} className="text-fg-3" aria-hidden />,
}
const STATE_TEXT: Record<StepState, string> = { done: 'Done', active: 'In progress', pending: 'Pending', skipped: 'Not reached' }

export function ResponseChain({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid gap-x-6 sm:grid-cols-2">
      {steps.map((s, i) => (
        <li key={s.label} className={cn('flex items-start gap-2 border-b border-line py-1.5 text-[12px]', s.state === 'pending' || s.state === 'skipped' ? 'text-fg-3' : 'text-fg')}>
          <span className="mt-0.5 shrink-0">{ICON[s.state]}</span>
          <span className="min-w-0 flex-1">
            <span className="font-medium">{i + 1}. {s.label}</span>
            <span className="sr-only"> — {STATE_TEXT[s.state]}</span>
            <span className="block truncate text-[11px] text-fg-3">{s.detail}</span>
          </span>
          {s.at && <span className="mono shrink-0 text-[11px] text-fg-3">{fmtTime(s.at)}</span>}
        </li>
      ))}
    </ol>
  )
}
