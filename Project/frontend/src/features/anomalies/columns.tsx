import { Ago } from '@/components/Ago'
import { SeverityBadge, StatusBadge } from '@/components/Badge'
import type { Column } from '@/components/DataTable'
import { ProviderTag } from '@/components/ProviderHealth'
import { humanize } from '@/lib/format'
import type { Anomaly, AnomalyMetric } from '@/types'

export const METRIC_LABEL: Record<AnomalyMetric, string> = {
  AVG_LATENCY: 'Average latency',
  P95_LATENCY: 'p95 latency',
  FAILURE_RATE: 'Failure rate',
  TIMEOUT_RATE: 'Timeout rate',
  REQUEST_VOLUME: 'Request volume',
  PROVIDER_ERRORS: 'Provider errors',
}

export function fmtAnomalyValue(a: Pick<Anomaly, 'unit'>, v: number): string {
  if (a.unit === 'ms') return `${Math.round(v).toLocaleString('en-IN')} ms`
  if (a.unit === '%') return `${v.toFixed(1)}%`
  return `${v.toFixed(1)} req/s`
}

export const anomalyColumns: Column<Anomaly>[] = [
  { key: 'id', header: 'Anomaly', render: (a) => <span className="mono font-medium text-fg">{a.id}</span> },
  { key: 'provider', header: 'Provider', render: (a) => <ProviderTag id={a.provider} /> },
  { key: 'metric', header: 'Metric', render: (a) => METRIC_LABEL[a.metric] },
  { key: 'observed', header: 'Observed', align: 'right', render: (a) => <span className="font-semibold">{fmtAnomalyValue(a, a.observed)}</span> },
  { key: 'baseline', header: 'Baseline', align: 'right', render: (a) => <span className="text-fg-3">{fmtAnomalyValue(a, a.baseline)}</span>, hideBelow: 'md' },
  { key: 'severity', header: 'Severity', render: (a) => <SeverityBadge severity={a.severity} /> },
  { key: 'detected', header: 'Detected', render: (a) => <Ago iso={a.detectedAt} />, hideBelow: 'md' },
  { key: 'state', header: 'State', render: (a) => <StatusBadge status={a.state} label={humanize(a.state)} /> },
]
