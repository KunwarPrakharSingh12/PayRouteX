import type { ReactNode } from 'react'
import { PageHeader, Panel } from '@/components/Panel'

const ENDPOINTS: [string, string, string][] = [
  ['POST', '/api/payments', 'Submit a simulated payment for routing'],
  ['GET', '/api/payments', 'List payments (search, filters, sort, page, pageSize)'],
  ['GET', '/api/payments/{id}', 'Payment detail with lifecycle, routing decision and audit'],
  ['GET', '/api/payments/{id}/attempts', 'Provider attempts for a payment'],
  ['GET', '/api/providers', 'Provider health, metrics and sandbox configuration'],
  ['GET', '/api/providers/{id}/metrics', 'Provider time series, transitions and recent errors'],
  ['POST', '/api/providers/{id}/simulate', 'Inject a fault or update sandbox configuration'],
  ['GET', '/api/anomalies', 'Anomalies (state, provider, severity, metric)'],
  ['GET', '/api/incidents', 'Incidents (state, severity, type, provider, search)'],
  ['GET', '/api/incidents/{id}', 'Incident detail'],
  ['GET', '/api/overview', 'KPI totals and time series for a window'],
  ['GET', '/api/routing/scores', 'Current routing scores, weights and preferred provider'],
  ['GET', '/api/routing/decisions', 'Recent routing decisions'],
  ['PUT', '/api/routing/weights', 'Update routing weights'],
  ['GET', '/api/system/health', 'Platform service health'],
  ['GET', '/api/simulation/state', 'Traffic generator state and last scenario'],
  ['GET', '/api/simulation/events', 'Activity stream'],
  ['POST', '/api/simulation/scenario', 'Apply a named failure scenario'],
  ['POST', '/api/simulation/traffic', 'Pause, resume or scale synthetic traffic'],
  ['GET', '/api/stream', 'Server-Sent Events: any message triggers a data refresh'],
]

function Doc({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel title={title} bodyClassName="space-y-2 p-3 text-[12.5px] leading-relaxed text-fg-2">
      {children}
    </Panel>
  )
}

export function DocsPage() {
  return (
    <>
      <PageHeader title="Documentation" description="Reference for the concepts and API contract this console is built on." />
      <div className="grid gap-3 xl:grid-cols-2">
        <Doc title="Routing model">
          <pre className="mono overflow-x-auto rounded-sm bg-surface-2 p-2 text-[11.5px] text-fg">{`score = 0.40 × success rate
      + 0.30 × normalised latency score
      + 0.20 × provider health score
      + 0.10 × load score`}</pre>
          <p>Only eligible providers are considered. DOWN providers are excluded; DEGRADED providers have their score multiplied by a penalty and receive reduced traffic. Weights are configurable on the Routing page.</p>
          <p>Traffic share is derived from final scores, so a provider that degrades loses traffic progressively rather than abruptly.</p>
        </Doc>
        <Doc title="Health states">
          <p><strong className="text-fg">HEALTHY</strong>: health score above 0.80. Full participation in routing.</p>
          <p><strong className="text-fg">DEGRADED</strong>: score below 0.80, or recovering. Penalised and receiving reduced traffic; an incident is opened.</p>
          <p><strong className="text-fg">DOWN</strong>: circuit open after sustained failure. Excluded from routing; periodic health probes decide when recovery begins.</p>
          <p>Recovery re-admits traffic in steps (10% → 100%) before the provider is declared stable and the incident resolves.</p>
        </Doc>
        <Doc title="Data modes">
          <p><code className="mono">VITE_DATA_MODE=live</code> uses the Spring Boot API only. Failures surface as error and stale states; no generated values are substituted.</p>
          <p><code className="mono">VITE_DATA_MODE=simulation</code> runs a stateful in-browser simulator behind the same typed service layer, for development before the backend exists. Both modes return identical domain models.</p>
        </Doc>
        <Doc title="Real-time updates">
          <p>In live mode the console subscribes to <code className="mono">/api/stream</code> (Server-Sent Events). Any event refreshes the visible queries. If the stream is unavailable the console falls back to polling.</p>
        </Doc>
        <Panel title="API contract" className="xl:col-span-2" flush>
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full border-collapse text-[12px]">
              <caption className="sr-only">API endpoints consumed by the console</caption>
              <thead>
                <tr className="border-b border-line bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-fg-3">
                  <th className="px-3 py-1.5">Method</th><th className="px-3 py-1.5">Path</th><th className="px-3 py-1.5">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {ENDPOINTS.map(([m, p, d]) => (
                  <tr key={m + p} className="border-b border-line last:border-b-0">
                    <td className="px-3 py-1.5 font-semibold text-fg">{m}</td>
                    <td className="mono px-3 py-1.5 text-fg">{p}</td>
                    <td className="px-3 py-1.5 text-fg-2">{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  )
}
