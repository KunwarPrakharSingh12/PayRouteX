import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataTable } from '@/components/DataTable'
import { Select } from '@/components/controls'
import { FilterBar } from '@/components/FilterBar'
import { Metric } from '@/components/Metric'
import { PageHeader, Panel } from '@/components/Panel'
import { QueryBoundary, StaleNotice } from '@/components/QueryBoundary'
import { EmptyState, ErrorState, SkeletonRows } from '@/components/states'
import { AnomalyDrawer } from '@/features/anomalies/AnomalyDrawer'
import { METRIC_LABEL, anomalyColumns } from '@/features/anomalies/columns'
import { useAnomalies } from '@/features/anomalies/queries'
import { humanize } from '@/lib/format'
import { PROVIDER_IDS, type AnomalyMetric, type AnomalyState, type ProviderId, type Severity } from '@/types'

const PAGE_SIZE = 20
const SEVERITIES: Severity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

export function AnomaliesPage() {
  const [params, setParams] = useSearchParams()
  const [state, setState] = useState<AnomalyState | ''>('')
  const [provider, setProvider] = useState<ProviderId | ''>('')
  const [severity, setSeverity] = useState<Severity | ''>('')
  const [metric, setMetric] = useState<AnomalyMetric | ''>('')
  const [page, setPage] = useState(1)

  const all = useAnomalies()
  const list = useAnomalies({ state: state || undefined, provider: provider || undefined, severity: severity || undefined, metric: metric || undefined })
  const dirty = !!(state || provider || severity || metric)
  const reset = () => { setState(''); setProvider(''); setSeverity(''); setMetric(''); setPage(1) }
  const reflow = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1) }

  const selectedId = params.get('anomaly')
  const selected = all.data?.find((a) => a.id === selectedId) ?? null
  const open = (id: string | null) => setParams(id ? { anomaly: id } : {}, { replace: !id })

  return (
    <>
      <PageHeader title="Anomalies" description="Deviations of provider metrics from their baselines, and how the system responded." />
      <div className="space-y-3">
        <QueryBoundary query={all} skeleton={<SkeletonRows rows={2} />}>
          {(a) => (
            <section aria-label="Anomaly summary" className="grid grid-cols-2 overflow-hidden rounded-md border-l border-t border-line bg-surface md:grid-cols-4">
              <Metric className="border-b border-r border-line px-3 py-2.5" label="Total anomalies" value={a.length} size="lg" />
              <Metric className="border-b border-r border-line px-3 py-2.5" label="Active" value={a.filter((x) => x.state === 'ACTIVE').length} tone={a.some((x) => x.state === 'ACTIVE') ? 'warn' : 'neutral'} size="lg" />
              <Metric className="border-b border-r border-line px-3 py-2.5" label="Resolved" value={a.filter((x) => x.state === 'RESOLVED').length} size="lg" />
              <Metric className="border-b border-r border-line px-3 py-2.5" label="High severity" value={a.filter((x) => x.severity === 'HIGH' || x.severity === 'CRITICAL').length} tone={a.some((x) => (x.severity === 'HIGH' || x.severity === 'CRITICAL') && x.state === 'ACTIVE') ? 'err' : 'neutral'} sub="High or critical" size="lg" />
            </section>
          )}
        </QueryBoundary>

        <Panel flush>
          <FilterBar dirty={dirty} onReset={reset}>
            <Select label="State" value={state} onChange={reflow(setState)} allLabel="All" options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'RESOLVED', label: 'Resolved' }]} className="w-[120px]" />
            <Select label="Provider" value={provider} onChange={reflow(setProvider)} allLabel="All" options={PROVIDER_IDS.map((p) => ({ value: p, label: p }))} className="w-[120px]" />
            <Select label="Severity" value={severity} onChange={reflow(setSeverity)} allLabel="All" options={SEVERITIES.map((s) => ({ value: s, label: humanize(s) }))} className="w-[120px]" />
            <Select label="Metric" value={metric} onChange={reflow(setMetric)} allLabel="All" options={(Object.keys(METRIC_LABEL) as AnomalyMetric[]).map((m) => ({ value: m, label: METRIC_LABEL[m] }))} className="w-[170px]" />
          </FilterBar>
          {list.data === undefined ? (
            list.isError ? <ErrorState error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} /> : <SkeletonRows rows={8} />
          ) : (
            <>
              <StaleNotice query={list} />
              <DataTable
                caption="Anomalies"
                columns={anomalyColumns}
                rows={list.data.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
                rowKey={(a) => a.id}
                selectedKey={selectedId}
                onRowClick={(a) => open(a.id)}
                busy={list.isPlaceholderData}
                pagination={{ page, pageSize: PAGE_SIZE, total: list.data.length, onPageChange: setPage }}
                empty={<EmptyState title={dirty ? 'No anomalies match these filters' : 'No anomalies detected'} hint={dirty ? 'Clear filters to see all anomalies.' : 'All monitored provider metrics are within baseline.'} />}
              />
            </>
          )}
        </Panel>
      </div>
      <AnomalyDrawer anomaly={selected} onClose={() => open(null)} />
    </>
  )
}
