import { Ago, Duration } from '@/components/Ago'
import { SeverityBadge, StatusBadge } from '@/components/Badge'
import type { Column } from '@/components/DataTable'
import { ProviderTag } from '@/components/ProviderHealth'
import { fmtTime, humanize } from '@/lib/format'
import type { Incident } from '@/types'

export const incidentColumns: Column<Incident>[] = [
  { key: 'id', header: 'Incident', sortKey: 'id', render: (i) => <span className="mono font-medium text-fg">{i.id}</span> },
  { key: 'severity', header: 'Severity', sortKey: 'severity', render: (i) => <SeverityBadge severity={i.severity} /> },
  { key: 'provider', header: 'Provider', sortKey: 'provider', render: (i) => <ProviderTag id={i.provider} /> },
  { key: 'type', header: 'Type', sortKey: 'type', render: (i) => humanize(i.type), hideBelow: 'md' },
  { key: 'state', header: 'State', sortKey: 'state', render: (i) => <StatusBadge status={i.state} /> },
  { key: 'started', header: 'Started', sortKey: 'startedAt', render: (i) => <Ago iso={i.startedAt} /> },
  { key: 'duration', header: 'Duration', sortKey: 'duration', align: 'right', render: (i) => <Duration from={i.startedAt} to={i.resolvedAt} />, hideBelow: 'lg' },
  { key: 'resolved', header: 'Resolved', render: (i) => (i.resolvedAt ? <span className="mono text-fg-2">{fmtTime(i.resolvedAt)}</span> : <span className="text-fg-3">—</span>), hideBelow: 'xl' },
  { key: 'action', header: 'Action taken', render: (i) => <span className="block max-w-[220px] truncate text-fg-2" title={i.actionTaken}>{i.actionTaken}</span>, hideBelow: 'xl' },
]
