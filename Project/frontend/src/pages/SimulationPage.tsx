import { Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { ActivityFeed } from '@/components/ActivityFeed'
import { Badge } from '@/components/Badge'
import { Button } from '@/components/Button'
import { Segmented, Select } from '@/components/controls'
import { PageHeader, Panel } from '@/components/Panel'
import { ProviderHealth, ProviderTag } from '@/components/ProviderHealth'
import { QueryBoundary } from '@/components/QueryBoundary'
import { SkeletonRows } from '@/components/states'
import { useAnomalies } from '@/features/anomalies/queries'
import { useIncidents } from '@/features/incidents/queries'
import { ProviderControls } from '@/features/providers/ProviderControls'
import { useProviders } from '@/features/providers/queries'
import { ResponseChain, buildChain } from '@/features/simulation/ResponseChain'
import { useApplyScenario, useSetTraffic, useSimulationEvents, useSimulationState } from '@/features/simulation/queries'
import { useToast } from '@/hooks/useToast'
import { fmtPct, humanize } from '@/lib/format'
import { PROVIDER_IDS, type ProviderId, type Scenario } from '@/types'

const SCENARIOS: { value: Scenario; label: string; hint: string }[] = [
  { value: 'NORMAL', label: 'Normal operation', hint: 'Restore every provider to baseline and resume traffic' },
  { value: 'HIGH_FAILURE_RATE', label: 'High failure rate', hint: 'Add 45% request failures to the target provider' },
  { value: 'PROVIDER_TIMEOUT', label: 'Provider timeout', hint: '40% of requests to the target never answer' },
  { value: 'LATENCY_SPIKE', label: 'Latency spike', hint: 'Target latency rises to 8× baseline' },
  { value: 'PROVIDER_OUTAGE', label: 'Provider outage', hint: 'Every request to the target fails or times out' },
  { value: 'PROVIDER_RECOVERY', label: 'Provider recovery', hint: 'Restore only the target to baseline behaviour' },
]

const MULTIPLIERS = [
  { value: '0.5', label: '0.5×' }, { value: '1', label: '1×' }, { value: '2', label: '2×' }, { value: '4', label: '4×' },
] as const

export function SimulationPage() {
  const [target, setTarget] = useState<ProviderId>('PROV-B')
  const toast = useToast()
  const state = useSimulationState()
  const events = useSimulationEvents(80)
  const providers = useProviders()
  const incidents = useIncidents({ provider: target })
  const anomalies = useAnomalies({ provider: target })
  const scenario = useApplyScenario()
  const traffic = useSetTraffic()

  const provider = providers.data?.find((p) => p.id === target)
  const latestIncident = incidents.data?.[0]

  const apply = (s: Scenario, label: string) =>
    scenario.mutate({ scenario: s, provider: target }, {
      onSuccess: () => toast.success(s === 'NORMAL' ? `${label} applied to all providers` : `${label} applied to ${target}`),
      onError: (e) => toast.error(`Scenario failed: ${e.message}`),
    })

  return (
    <>
      <PageHeader title="Simulation" description="Failure-injection console for the provider sandboxes. Every effect below flows through the real health, routing, anomaly and incident logic." />
      <div className="space-y-3">
        <div className="grid gap-3 xl:grid-cols-3">
          <Panel title="Scenarios" description="Applied to the target provider" bodyClassName="space-y-3 p-3">
            <Select label="Target provider" value={target} onChange={(v) => setTarget((v || 'PROV-B') as ProviderId)} options={PROVIDER_IDS.map((p) => ({ value: p, label: p }))} />
            <ul className="divide-y divide-line rounded-sm border border-line">
              {SCENARIOS.map((s) => {
                const active = state.data?.activeScenario === s.value
                return (
                  <li key={s.value}>
                    <button type="button" disabled={scenario.isPending || (state.data === undefined)} onClick={() => apply(s.value, s.label)} className="flex w-full items-start justify-between gap-2 px-2.5 py-2 text-left hover:bg-surface-2 disabled:opacity-50">
                      <span className="min-w-0">
                        <span className="block text-[12.5px] font-medium text-fg">{s.label}</span>
                        <span className="block text-[11px] text-fg-3">{s.hint}</span>
                      </span>
                      {active && <Badge tone="info">Last applied</Badge>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </Panel>

          <Panel title="Traffic generator" description="Synthetic payment load" bodyClassName="space-y-3 p-3">
            <QueryBoundary query={state} skeleton={<SkeletonRows rows={2} />}>
              {(s) => (
                <>
                  <div className="flex items-center gap-2">
                    <Button variant={s.running ? 'secondary' : 'primary'} disabled={traffic.isPending} onClick={() => traffic.mutate({ running: !s.running })}>
                      {s.running ? <><Pause size={13} aria-hidden /> Pause traffic</> : <><Play size={13} aria-hidden /> Resume traffic</>}
                    </Button>
                    <Badge tone={s.running ? 'ok' : 'warn'}>{s.running ? 'Running' : 'Paused'}</Badge>
                  </div>
                  <div className="flex items-center gap-2 text-[12px] text-fg-2">
                    Rate
                    <Segmented label="Traffic rate multiplier" value={String(s.trafficMultiplier)} onChange={(v) => traffic.mutate({ multiplier: Number(v) })} options={MULTIPLIERS} />
                  </div>
                  <p className="text-[11px] text-fg-3">Higher rates raise provider load; sustained load above ~70% increases latency.</p>
                </>
              )}
            </QueryBoundary>
            <div className="border-t border-line pt-3">
              <div className="eyebrow mb-1.5">Provider state</div>
              <QueryBoundary query={providers} skeleton={<SkeletonRows rows={3} />}>
                {(list) => (
                  <ul className="space-y-1.5">
                    {list.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-2 text-[12px]">
                        <ProviderTag id={p.id} />
                        <span className="flex items-center gap-3">
                          <span className="text-fg-3">{fmtPct(p.trafficShare, 0)} traffic</span>
                          <ProviderHealth state={p.state} recovering={p.recovering} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </QueryBoundary>
            </div>
          </Panel>

          <Panel title={`Self-healing sequence · ${target}`} description="Derived from the provider’s latest incident and linked anomalies" bodyClassName="p-3">
            {provider ? <ResponseChain steps={buildChain(provider, latestIncident, anomalies.data ?? [])} /> : <QueryBoundary query={providers} skeleton={<SkeletonRows rows={6} />}>{() => null}</QueryBoundary>}
            {latestIncident && <p className="mt-2 text-[11px] text-fg-3">Latest incident: <span className="mono">{latestIncident.id}</span> · {humanize(latestIncident.state)}</p>}
          </Panel>
        </div>

        <div className="grid gap-3 xl:grid-cols-3">
          <Panel title={`Provider controls · ${target}`} description="Engineering controls for the sandbox configuration" className="xl:col-span-2" flush>
            {provider ? <ProviderControls key={target} provider={provider} /> : <QueryBoundary query={providers} skeleton={<SkeletonRows rows={6} />}>{() => null}</QueryBoundary>}
          </Panel>
          <Panel title="Activity stream" description="Newest first" flush>
            <QueryBoundary query={events} skeleton={<SkeletonRows rows={8} />}>{(list) => <ActivityFeed events={list} maxHeight={460} />}</QueryBoundary>
          </Panel>
        </div>
      </div>
    </>
  )
}
