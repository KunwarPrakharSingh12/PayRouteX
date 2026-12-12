import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataTable, type SortState } from '@/components/DataTable'
import { Select } from '@/components/controls'
import { FilterBar } from '@/components/FilterBar'
import { Metric } from '@/components/Metric'
import { PageHeader, Panel } from '@/components/Panel'
import { QueryBoundary, StaleNotice } from '@/components/QueryBoundary'
import { EmptyState, ErrorState, SkeletonRows } from '@/components/states'
import { useDebounced } from '@/hooks/useDebounced'
import { incidentColumns } from '@/features/incidents/columns'
import { IncidentDrawer } from '@/features/incidents/IncidentDrawer'
import { useIncidents } from '@/features/incidents/queries'
import { humanize } from '@/lib/format'
import { PROVIDER_IDS, type Incident, type IncidentType, type ProviderId, type Severity } from '@/types'

const PAGE_SIZE = 15
const SEVERITIES: Severity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const TYPES: IncidentType[] = ['PROVIDER_OUTAGE', 'HIGH_FAILURE_RATE', 'LATENCY_SPIKE', 'TIMEOUT_RATE', 'DEPENDENCY_FAILURE', 'OTHER']
const SEVERITY_RANK: Record<Severity, number> = { LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 }

function sortValue(i: Incident, key: string): string | number {
  switch (key) {
    case 'severity': return SEVERITY_RANK[i.severity]
    case 'duration': return (i.resolvedAt ? new Date(i.resolvedAt).getTime() : Date.now()) - new Date(i.startedAt).getTime()
    case 'startedAt': return i.startedAt
    case 'id': return i.id
    case 'provider': return i.provider
    case 'type': return i.type
    case 'state': return i.state
    default: return i.startedAt
  }
}

export function IncidentsPage() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [state, setState] = useState<'ACTIVE' | 'RESOLVED' | ''>('')
  const [severity, setSeverity] = useState<Severity | ''>('')
  const [type, setType] = useState<IncidentType | ''>('')
  const [provider, setProvider] = useState<ProviderId | ''>('')
  const [sort, setSort] = useState<SortState>({ key: 'startedAt', dir: 'desc' })
  const [page, setPage] = useState(1)
  const debounced = useDebounced(search)

  const all = useIncidents()
  const list = useIncidents({ search: debounced || undefined, state: state || undefined, severity: severity || undefined, type: type || undefined, provider: provider || undefined })
  const dirty = !!(search || state || severity || type || provider)
  const reflow = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1) }

  const rows = useMemo(() => {
    const dir = sort.dir === 'asc' ? 1 : -1
    return [...(list.data ?? [])].sort((a, b) => {
      const av = sortValue(a, sort.key)
      const bv = sortValue(b, sort.key)
      return (av < bv ? -1 : av > bv ? 1 : 0) * dir
    })
  }, [list.data, sort])

  const selectedId = params.get('incident')
  const selected = all.data?.find((i) => i.id === selectedId) ?? null
  const open = (id: string | null) => setParams(id ? { incident: id } : {}, { replace: !id })

  return (
    <>
      <PageHeader title="Incidents" description="Provider incidents opened automatically by the orchestrator, with the automated response and recovery progress." />
      <div className="space-y-3">
        <QueryBoundary query={all} skeleton={<SkeletonRows rows={2} />}>
          {(a) => (
            <section aria-label="Incident summary" className="grid grid-cols-2 overflow-hidden rounded-md border-l border-t border-line bg-surface md:grid-cols-4">
              <Metric className="border-b border-r border-line px-3 py-2.5" label="Active incidents" value={a.filter((x) => x.state !== 'RESOLVED').length} tone={a.some((x) => x.state !== 'RESOLVED') ? 'err' : 'neutral'} size="lg" />
              <Metric className="border-b border-r border-line px-3 py-2.5" label="Resolved" value={a.filter((x) => x.state === 'RESOLVED').length} size="lg" />
              <Metric className="border-b border-r border-line px-3 py-2.5" label="Critical" value={a.filter((x) => x.severity === 'CRITICAL').length} size="lg" />
              <Metric className="border-b border-r border-line px-3 py-2.5" label="Recovering" value={a.filter((x) => x.state === 'RECOVERING').length} sub="traffic being re-admitted" size="lg" />
            </section>
          )}
        </QueryBoundary>

        <Panel flush>
          <FilterBar search={{ value: search, onChange: reflow(setSearch), placeholder: 'Incident ID, provider or summary' }} dirty={dirty} onReset={() => { setSearch(''); setState(''); setSeverity(''); setType(''); setProvider(''); setPage(1) }}>
            <Select label="State" value={state} onChange={reflow(setState)} allLabel="All" options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'RESOLVED', label: 'Resolved' }]} className="w-[110px]" />
            <Select label="Severity" value={severity} onChange={reflow(setSeverity)} allLabel="All" options={SEVERITIES.map((s) => ({ value: s, label: humanize(s) }))} className="w-[110px]" />
            <Select label="Type" value={type} onChange={reflow(setType)} allLabel="All" options={TYPES.map((t) => ({ value: t, label: humanize(t) }))} className="w-[170px]" />
            <Select label="Provider" value={provider} onChange={reflow(setProvider)} allLabel="All" options={PROVIDER_IDS.map((p) => ({ value: p, label: p }))} className="w-[110px]" />
          </FilterBar>
          {list.data === undefined ? (
            list.isError ? <ErrorState error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} /> : <SkeletonRows rows={8} />
          ) : (
            <>
              <StaleNotice query={list} />
              <DataTable
                caption="Incidents"
                columns={incidentColumns}
                rows={rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
                rowKey={(i) => i.id}
                sort={sort}
                onSortChange={(s) => { setSort(s); setPage(1) }}
                selectedKey={selectedId}
                onRowClick={(i) => open(i.id)}
                busy={list.isPlaceholderData}
                pagination={{ page, pageSize: PAGE_SIZE, total: rows.length, onPageChange: setPage }}
                empty={<EmptyState title={dirty ? 'No incidents match these filters' : 'No incidents recorded'} hint={dirty ? 'Clear filters to see all incidents.' : 'Incidents open automatically when a provider degrades or goes down. Inject a fault from Simulation to see one.'} />}
              />
            </>
          )}
        </Panel>
      </div>
      <IncidentDrawer incident={selected} onClose={() => open(null)} />
    </>
  )
}
