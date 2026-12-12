import { Pause, Play, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Field, Select } from '@/components/controls'
import { DataTable, type SortState } from '@/components/DataTable'
import { FilterBar } from '@/components/FilterBar'
import { PageHeader, Panel } from '@/components/Panel'
import { EmptyState, ErrorState, SkeletonRows } from '@/components/states'
import { StaleNotice } from '@/components/QueryBoundary'
import { useDebounced } from '@/hooks/useDebounced'
import { useHoldWhileHovered } from '@/hooks/useHoldWhileHovered'
import { paymentColumns } from '@/features/transactions/columns'
import { PaymentDrawer } from '@/features/transactions/PaymentDrawer'
import { NewPaymentModal, currencyOptions, methodOptions } from '@/features/transactions/NewPaymentModal'
import { usePayments } from '@/features/transactions/queries'
import { humanize } from '@/lib/format'
import { PROVIDER_IDS, type Currency, type PaymentMethod, type PaymentQuery, type PaymentSortKey, type PaymentStatus, type ProviderId } from '@/types'

const PAGE_SIZE = 25
const STATUSES: PaymentStatus[] = ['SUCCESS', 'FAILED', 'PROCESSING', 'FALLBACK', 'TIMEOUT']
const statusOptions = STATUSES.map((s) => ({ value: s, label: humanize(s) }))
const providerOptions = PROVIDER_IDS.map((p) => ({ value: p, label: p }))
const NUM = 'h-7 w-full rounded-sm border border-line-strong bg-surface px-2 text-[12px] text-fg'

interface Filters {
  search: string
  status: PaymentStatus | ''
  provider: ProviderId | ''
  method: PaymentMethod | ''
  currency: Currency | ''
  from: string
  to: string
  min: string
  max: string
}

const EMPTY: Filters = { search: '', status: '', provider: '', method: '', currency: '', from: '', to: '', min: '', max: '' }
const toIso = (local: string) => (local ? new Date(local).toISOString() : undefined)
const toNum = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? undefined : Number(v))

export function TransactionsPage() {
  const [params, setParams] = useSearchParams()
  const [filters, setFilters] = useState<Filters>(EMPTY)
  const [sort, setSort] = useState<SortState>({ key: 'createdAt', dir: 'desc' })
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const search = useDebounced(filters.search)

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => {
    setFilters((f) => ({ ...f, [k]: v }))
    setPage(1)
  }

  const query = useMemo<PaymentQuery>(
    () => ({
      search: search || undefined,
      status: filters.status || undefined,
      provider: filters.provider || undefined,
      method: filters.method || undefined,
      currency: filters.currency || undefined,
      from: toIso(filters.from),
      to: toIso(filters.to),
      minAmount: toNum(filters.min),
      maxAmount: toNum(filters.max),
      sort: sort.key as PaymentSortKey,
      dir: sort.dir,
      page,
      pageSize: PAGE_SIZE,
    }),
    [search, filters, sort, page],
  )
  const payments = usePayments(query)
  const hold = useHoldWhileHovered(payments.data, JSON.stringify(query))
  const shown = hold.shown
  const dirty = JSON.stringify(filters) !== JSON.stringify(EMPTY)
  const selected = params.get('payment')

  const openPayment = (id: string | null) => {
    const next = new URLSearchParams(params)
    if (id) next.set('payment', id)
    else next.delete('payment')
    setParams(next, { replace: !id })
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        description="Search, filter and investigate individual simulated payments, including routing and retry behaviour."
        actions={
          <>
            <Button aria-pressed={hold.paused} onClick={hold.togglePaused} title="The list also pauses while the pointer is over it">
              {hold.held ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
              {hold.paused ? 'Resume updates' : hold.hovering ? 'Paused (hovering)' : 'Live · pause'}
            </Button>
            <Button variant="primary" onClick={() => setCreating(true)}><Plus size={13} aria-hidden /> New simulated payment</Button>
          </>
        }
      />
      <Panel flush>
        <FilterBar search={{ value: filters.search, onChange: (v) => set('search', v), placeholder: 'Payment ID or merchant' }} dirty={dirty} onReset={() => { setFilters(EMPTY); setPage(1) }}>
          <Select label="Status" value={filters.status} onChange={(v) => set('status', v)} options={statusOptions} allLabel="All" className="w-[120px]" />
          <Select label="Provider" value={filters.provider} onChange={(v) => set('provider', v)} options={providerOptions} allLabel="All" className="w-[110px]" />
          <Select label="Method" value={filters.method} onChange={(v) => set('method', v)} options={methodOptions} allLabel="All" className="w-[120px]" />
          <Select label="Currency" value={filters.currency} onChange={(v) => set('currency', v)} options={currencyOptions} allLabel="All" className="w-[90px]" />
          <div className="hidden basis-full xl:block" />
          <Field label="From" className="w-[168px]">{(id) => <input id={id} type="datetime-local" className={NUM} value={filters.from} onChange={(e) => set('from', e.target.value)} />}</Field>
          <Field label="To" className="w-[168px]">{(id) => <input id={id} type="datetime-local" className={NUM} value={filters.to} onChange={(e) => set('to', e.target.value)} />}</Field>
          <Field label="Min amount" className="w-[90px]">{(id) => <input id={id} inputMode="decimal" className={NUM} value={filters.min} onChange={(e) => set('min', e.target.value)} />}</Field>
          <Field label="Max amount" className="w-[90px]">{(id) => <input id={id} inputMode="decimal" className={NUM} value={filters.max} onChange={(e) => set('max', e.target.value)} />}</Field>
        </FilterBar>
        {shown === undefined ? (
          payments.isError ? <ErrorState error={payments.error} onRetry={() => void payments.refetch()} retrying={payments.isFetching} /> : <SkeletonRows rows={10} />
        ) : (
          <>
            <StaleNotice query={payments} />
            <div {...hold.hoverHandlers}>
            <DataTable
              caption="Payments"
              columns={paymentColumns}
              rows={shown.items}
              rowKey={(p) => p.id}
              sort={sort}
              onSortChange={(s) => { setSort(s); setPage(1) }}
              onRowClick={(p) => openPayment(p.id)}
              selectedKey={selected}
              busy={payments.isPlaceholderData}
              pagination={{ page: shown.page, pageSize: shown.pageSize, total: shown.total, onPageChange: setPage }}
              empty={dirty
                ? <EmptyState title="No transactions match these filters" hint="Widen the date or amount range, or clear filters." action={<Button size="sm" onClick={() => { setFilters(EMPTY); setPage(1) }}>Clear filters</Button>} />
                : <EmptyState title="No transactions yet" hint="Payments appear here as the orchestrator processes them." />}
            />
            </div>
          </>
        )}
      </Panel>
      <PaymentDrawer id={selected} onClose={() => openPayment(null)} />
      <NewPaymentModal open={creating} onClose={() => setCreating(false)} />
    </>
  )
}
