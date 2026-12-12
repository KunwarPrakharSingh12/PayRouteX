import { StatusBadge } from '@/components/Badge'
import type { Column } from '@/components/DataTable'
import { ProviderTag } from '@/components/ProviderHealth'
import { fmtDateTime, fmtMs, fmtTime, humanize } from '@/lib/format'
import type { Payment } from '@/types'

const amount = (p: Payment) => p.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const paymentColumns: Column<Payment>[] = [
  { key: 'id', header: 'Payment ID', render: (p) => <span className="mono font-medium text-fg">{p.id}</span> },
  { key: 'merchant', header: 'Merchant', sortKey: 'merchant', render: (p) => <span className="block max-w-[180px] truncate">{p.merchant}</span>, hideBelow: 'md' },
  { key: 'amount', header: 'Amount', sortKey: 'amount', align: 'right', render: (p) => <span className="font-medium">{amount(p)}</span> },
  { key: 'currency', header: 'Cur.', render: (p) => <span className="text-fg-3">{p.currency}</span> },
  { key: 'method', header: 'Method', render: (p) => humanize(p.method), hideBelow: 'lg' },
  { key: 'status', header: 'Status', sortKey: 'status', render: (p) => <StatusBadge status={p.status} /> },
  { key: 'provider', header: 'Provider', render: (p) => (p.provider ? <ProviderTag id={p.provider} /> : <span className="text-fg-3">—</span>) },
  { key: 'latency', header: 'Latency', sortKey: 'latencyMs', align: 'right', render: (p) => (p.status === 'PROCESSING' ? <span className="text-fg-3">…</span> : fmtMs(p.latencyMs)), hideBelow: 'md' },
  { key: 'attempts', header: 'Attempts', sortKey: 'attempts', align: 'right', render: (p) => p.attempts, hideBelow: 'xl' },
  { key: 'createdAt', header: 'Created at', sortKey: 'createdAt', render: (p) => <span className="mono text-fg-2" title={fmtDateTime(p.createdAt)}>{fmtTime(p.createdAt, true)}</span>, hideBelow: 'lg' },
]

/** Reduced column set used where space is tight (overview, drawers). */
export const compactPaymentColumns = paymentColumns.filter((c) => ['id', 'amount', 'currency', 'status', 'provider', 'latency'].includes(c.key))
