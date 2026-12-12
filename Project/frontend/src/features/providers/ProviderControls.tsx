import { AlertOctagon, Gauge, HeartPulse, Timer, Zap } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/Button'
import { Slider, Switch } from '@/components/controls'
import { useToast } from '@/hooks/useToast'
import type { Provider, ProviderConfig, SimulateAction } from '@/types'
import { useSimulateProvider } from './queries'

interface SliderSpec {
  key: Exclude<keyof ProviderConfig, 'outage'>
  label: string
  min: number
  max: number
  step?: number
  unit: string
  hint: string
}

const SLIDERS: SliderSpec[] = [
  { key: 'successRate', label: 'Baseline success rate', min: 0, max: 100, step: 0.1, unit: '%', hint: 'Probability a request is approved' },
  { key: 'latencyMs', label: 'Mean latency', min: 10, max: 2500, step: 10, unit: ' ms', hint: 'Orchestrator times out attempts at 3,000 ms' },
  { key: 'failureRate', label: 'Injected failure rate', min: 0, max: 100, unit: '%', hint: 'Added on top of baseline failures' },
  { key: 'timeoutRate', label: 'Timeout rate', min: 0, max: 100, step: 0.5, unit: '%', hint: 'Requests that never answer' },
  { key: 'rateLimitRps', label: 'Rate limit', min: 0, max: 20, unit: ' rps', hint: '0 disables; excess requests get HTTP 429' },
  { key: 'loadPct', label: 'Background load', min: 0, max: 100, unit: '%', hint: 'Raises latency above ~70% utilisation' },
]

const ACTIONS: { action: SimulateAction; label: string; icon: typeof Zap; danger?: boolean; done: string }[] = [
  { action: 'LATENCY_SPIKE', label: 'Latency spike', icon: Gauge, done: 'Latency spike injected' },
  { action: 'HIGH_FAILURE_RATE', label: 'Failure burst', icon: Zap, done: 'Failure injection applied' },
  { action: 'TIMEOUTS', label: 'Timeouts', icon: Timer, done: 'Timeout injection applied' },
  { action: 'OUTAGE', label: 'Outage', icon: AlertOctagon, danger: true, done: 'Outage injected' },
  { action: 'RECOVER', label: 'Recover', icon: HeartPulse, done: 'Baseline restored' },
]

export function ProviderControls({ provider }: { provider: Provider }) {
  const [edited, setEdited] = useState<Partial<ProviderConfig>>({})
  const simulate = useSimulateProvider()
  const toast = useToast()
  const value = <K extends keyof ProviderConfig>(k: K): ProviderConfig[K] => (edited[k] ?? provider.config[k]) as ProviderConfig[K]
  const dirty = Object.keys(edited).length > 0

  const run = (action: SimulateAction, done: string, config?: Partial<ProviderConfig>) =>
    simulate.mutate(
      { id: provider.id, req: { action, config } },
      {
        onSuccess: () => {
          toast.success(`${provider.id}: ${done}`)
          setEdited({})
        },
        onError: (e) => toast.error(`${provider.id}: ${e.message}`),
      },
    )

  return (
    <div className="space-y-4 p-3">
      <div>
        <div className="eyebrow mb-1.5">Fault injection</div>
        <div className="flex flex-wrap gap-2">
          {ACTIONS.map((a) => (
            <Button key={a.action} variant={a.danger ? 'danger' : 'secondary'} disabled={simulate.isPending} onClick={() => run(a.action, a.done)}>
              <a.icon size={13} aria-hidden /> {a.label}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <div className="eyebrow mb-1.5">Sandbox behaviour</div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
          {SLIDERS.map((s) => (
            <Slider key={s.key} label={s.label} min={s.min} max={s.max} step={s.step} unit={s.unit} hint={s.hint} value={value(s.key)} onChange={(v) => setEdited((e) => ({ ...e, [s.key]: v }))} />
          ))}
          <div className="flex items-end pb-1">
            <Switch label="Hard outage (all requests fail)" checked={value('outage')} onChange={(v) => setEdited((e) => ({ ...e, outage: v }))} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-line pt-3">
        <Button variant="primary" disabled={!dirty || simulate.isPending} onClick={() => run('UPDATE_CONFIG', 'configuration applied', edited)}>
          {simulate.isPending ? 'Applying…' : 'Apply configuration'}
        </Button>
        <Button variant="ghost" disabled={!dirty} onClick={() => setEdited({})}>Discard changes</Button>
        <span className="text-[11.5px] text-fg-3">{dirty ? `${Object.keys(edited).length} unsaved change(s)` : 'Showing the provider’s current sandbox configuration'}</span>
      </div>
    </div>
  )
}
