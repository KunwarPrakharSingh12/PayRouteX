import { Link } from 'react-router-dom'
import { Ago } from '@/components/Ago'
import { Badge, SeverityBadge, StatusBadge } from '@/components/Badge'
import { Metric } from '@/components/Metric'
import { SideDrawer } from '@/components/Overlay'
import { ProviderTag } from '@/components/ProviderHealth'
import { fmtDateTime } from '@/lib/format'
import type { Anomaly } from '@/types'
import { METRIC_LABEL, fmtAnomalyValue } from './columns'

export function AnomalyDrawer({ anomaly, onClose }: { anomaly: Anomaly | null; onClose: () => void }) {
  return (
    <SideDrawer open={!!anomaly} onClose={onClose} title={anomaly?.id ?? 'Anomaly'} subtitle={anomaly ? METRIC_LABEL[anomaly.metric] : undefined}>
      {anomaly && (
        <div className="space-y-4 p-4">
          <section>
            <h3 className="eyebrow mb-1">What changed</h3>
            <p className="text-[13px] leading-snug text-fg">{anomaly.summary || `${METRIC_LABEL[anomaly.metric]} deviated from its baseline.`}</p>
          </section>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            <Metric label="Observed" value={fmtAnomalyValue(anomaly, anomaly.observed)} tone={anomaly.state === 'ACTIVE' ? 'err' : 'neutral'} size="lg" />
            <Metric label="Baseline" value={fmtAnomalyValue(anomaly, anomaly.baseline)} size="lg" />
            <Metric label="Severity" value={<SeverityBadge severity={anomaly.severity} />} />
            <Metric label="Affected provider" value={<ProviderTag id={anomaly.provider} />} />
            <Metric label="State" value={<StatusBadge status={anomaly.state} />} />
            <Metric label="Detected" value={fmtDateTime(anomaly.detectedAt)} sub={<Ago iso={anomaly.detectedAt} />} />
            {anomaly.resolvedAt && <Metric label="Resolved" value={fmtDateTime(anomaly.resolvedAt)} />}
          </div>
          <section className="border-t border-line pt-3">
            <h3 className="eyebrow mb-1">System response</h3>
            <p className="text-[12.5px] text-fg">{anomaly.systemResponse}</p>
            <div className="mt-2 flex items-center gap-2 text-[12px] text-fg-2">
              Self-healing reacted:
              <Badge tone={anomaly.selfHealingReacted ? 'ok' : 'neutral'}>{anomaly.selfHealingReacted ? 'Yes' : 'Not yet'}</Badge>
            </div>
          </section>
          {anomaly.incidentId && (
            <section className="border-t border-line pt-3 text-[12.5px]">
              <h3 className="eyebrow mb-1">Related incident</h3>
              <Link to={`/incidents?incident=${anomaly.incidentId}`} className="mono font-medium text-accent hover:underline">{anomaly.incidentId}</Link>
            </section>
          )}
          <p className="border-t border-line pt-3 text-[11px] text-fg-3">
            Detection compares a rolling 20-second window against the provider’s baseline; an anomaly opens after three consecutive breaching evaluations and closes after six clear ones.
          </p>
        </div>
      )}
    </SideDrawer>
  )
}
