import { PageHeader, Panel } from '@/components/Panel'
import { QueryBoundary } from '@/components/QueryBoundary'
import { ServiceHealthRow } from '@/components/ServiceHealth'
import { EmptyState, SkeletonRows } from '@/components/states'
import { DependencyMap } from '@/features/system-health/DependencyMap'
import { useSystemHealth } from '@/features/system-health/queries'
import { fmtTime } from '@/lib/format'

export function SystemHealthPage() {
  const health = useSystemHealth()
  return (
    <>
      <PageHeader title="System health" description="Status of the platform’s own services and their dependencies." />
      <div className="space-y-3">
        <Panel
          title="Services"
          description={health.data ? `Last health check ${fmtTime(health.data.generatedAt)}` : undefined}
          flush
        >
          <QueryBoundary query={health} skeleton={<SkeletonRows rows={8} />} isEmpty={(d) => d.services.length === 0} empty={<EmptyState title="No services reported" />}>
            {(d) => (
              <>
                <div className="hidden grid-cols-[1.4fr_0.8fr_repeat(4,1fr)] gap-x-4 border-b border-line bg-surface-2 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-fg-3 md:grid">
                  <span>Service</span><span>Status</span><span>Uptime</span><span>Latency</span><span>Request rate</span><span>Error rate</span>
                </div>
                {d.services.map((s) => <ServiceHealthRow key={s.id} service={s} />)}
              </>
            )}
          </QueryBoundary>
        </Panel>
        <Panel title="Dependency map" description="An arrow points from a service to the services it depends on">
          <QueryBoundary query={health} skeleton={<SkeletonRows rows={4} />}>{(d) => <DependencyMap services={d.services} />}</QueryBoundary>
        </Panel>
      </div>
    </>
  )
}
