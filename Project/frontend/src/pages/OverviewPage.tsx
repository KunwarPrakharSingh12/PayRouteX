import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/Button'
import { DataTable } from '@/components/DataTable'
import { Panel, PageHeader } from '@/components/Panel'
import { ProviderCard } from '@/components/ProviderCard'
import { QueryBoundary, StaleNotice } from '@/components/QueryBoundary'
import { ServiceHealthList } from '@/components/ServiceHealth'
import { EmptyState, Skeleton, SkeletonRows } from '@/components/states'
import { anomalyColumns } from '@/features/anomalies/columns'
import { useAnomalies } from '@/features/anomalies/queries'
import { PerformanceChart, RoutingDistributionChart } from '@/features/dashboard/charts'
import { KpiStrip } from '@/features/dashboard/KpiStrip'
import { useOverview } from '@/features/dashboard/queries'
import { incidentColumns } from '@/features/incidents/columns'
import { useIncidents } from '@/features/incidents/queries'
import { useProviders } from '@/features/providers/queries'
import { useSystemHealth } from '@/features/system-health/queries'
import { compactPaymentColumns } from '@/features/transactions/columns'
import { NewPaymentModal } from '@/features/transactions/NewPaymentModal'
import { usePayments } from '@/features/transactions/queries'

const RECENT_COUNT = 6
const INCIDENT_COLUMNS = incidentColumns.filter((c) => c.key !== 'duration')

function ViewAll({ to }: { to: string }) {
  return <Link to={to} className="text-[11.5px] font-medium text-accent hover:underline">View all</Link>
}

export function OverviewPage() {
  const [windowMin, setWindowMin] = useState('10')
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()
  const overview = useOverview(Number(windowMin))
  const providers = useProviders()
  const incidents = useIncidents()
  const anomalies = useAnomalies()
  const payments = usePayments({ page: 1, pageSize: RECENT_COUNT, sort: 'createdAt', dir: 'desc' })
  const health = useSystemHealth()

  return (
    <>
      <PageHeader
        title="Operations overview"
        description="Live view of payment outcomes, provider health and automated routing response."
        actions={<Button variant="primary" onClick={() => setCreating(true)}><Plus size={13} aria-hidden /> New simulated payment</Button>}
      />
      <div className="space-y-3">
        <QueryBoundary query={overview} skeleton={<Skeleton className="h-[148px] w-full" />}>
          {(d) => <KpiStrip data={d} windowMinutes={windowMin} onWindowChange={setWindowMin} />}
        </QueryBoundary>

        <div className="grid gap-3 xl:grid-cols-3">
          <Panel title="Payment performance" description="Outcomes per interval and end-to-end latency" className="xl:col-span-2">
            <QueryBoundary query={overview} skeleton={<Skeleton className="h-[270px] w-full" />} isEmpty={(d) => d.totals.total === 0} empty={<EmptyState title="No transactions in this window" hint="Traffic will appear here once payments are processed. Resume synthetic traffic from Simulation, or create a payment." />}>
              {(d) => <PerformanceChart points={d.series} />}
            </QueryBoundary>
          </Panel>
          <Panel title="Routing distribution" description="Share of provider attempts over time">
            <QueryBoundary query={overview} skeleton={<Skeleton className="h-[270px] w-full" />} isEmpty={(d) => d.totals.total === 0} empty={<EmptyState title="No routing activity" />}>
              {(d) => <RoutingDistributionChart points={d.series} />}
            </QueryBoundary>
          </Panel>
        </div>

        <section aria-label="Providers">
          <div className="mb-1.5 flex items-center justify-between">
            <h2 className="text-[12.5px] font-semibold">Providers</h2>
            <ViewAll to="/providers" />
          </div>
          <QueryBoundary query={providers} skeleton={<div className="grid gap-3 md:grid-cols-3"><Skeleton className="h-[250px]" /><Skeleton className="h-[250px]" /><Skeleton className="h-[250px]" /></div>} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No providers reported" hint="The backend returned an empty provider list." />}>
            {(list) => (
              <div className="grid gap-3 md:grid-cols-3">
                {list.map((p) => <ProviderCard key={p.id} provider={p} onSelect={(x) => navigate(`/providers?provider=${x.id}`)} />)}
              </div>
            )}
          </QueryBoundary>
        </section>

        <div className="grid gap-3 xl:grid-cols-2">
          <Panel title="Recent incidents" actions={<ViewAll to="/incidents" />} flush>
            <QueryBoundary query={incidents} skeleton={<SkeletonRows rows={4} />} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No incidents recorded" hint="Incidents open automatically when a provider degrades or goes down." />}>
              {(list) => <DataTable caption="Recent incidents" columns={INCIDENT_COLUMNS} rows={list.slice(0, 5)} rowKey={(i) => i.id} onRowClick={(i) => navigate(`/incidents?incident=${i.id}`)} />}
            </QueryBoundary>
          </Panel>
          <Panel title="Recent anomalies" actions={<ViewAll to="/anomalies" />} flush>
            <QueryBoundary query={anomalies} skeleton={<SkeletonRows rows={4} />} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No anomalies detected" hint="Provider metrics are within their baseline ranges." />}>
              {(list) => <DataTable caption="Recent anomalies" columns={anomalyColumns} rows={list.slice(0, 5)} rowKey={(a) => a.id} onRowClick={(a) => navigate(`/anomalies?anomaly=${a.id}`)} />}
            </QueryBoundary>
          </Panel>
        </div>

        <div className="grid gap-3 xl:grid-cols-3">
          <Panel title="Recent transactions" actions={<ViewAll to="/transactions" />} flush className="xl:col-span-2">
            <StaleNotice query={payments} />
            {payments.data ? (
              <DataTable caption="Recent transactions" columns={compactPaymentColumns} rows={payments.data.items} rowKey={(p) => p.id} onRowClick={(p) => navigate(`/transactions?payment=${p.id}`)} empty={<EmptyState title="No transactions yet" hint="Create a simulated payment to see it routed." />} />
            ) : (
              <QueryBoundary query={payments} skeleton={<SkeletonRows />}>{() => null}</QueryBoundary>
            )}
          </Panel>
          <Panel title="System health" actions={<ViewAll to="/system-health" />} flush>
            <QueryBoundary query={health} skeleton={<SkeletonRows rows={8} />}>{(d) => <ServiceHealthList services={d.services} />}</QueryBoundary>
          </Panel>
        </div>
      </div>
      <NewPaymentModal open={creating} onClose={() => setCreating(false)} />
    </>
  )
}
