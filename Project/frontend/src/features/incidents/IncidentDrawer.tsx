import { Check, Circle } from 'lucide-react'
import { Ago, Duration } from '@/components/Ago'
import { SeverityBadge, StatusBadge } from '@/components/Badge'
import { Metric } from '@/components/Metric'
import { SideDrawer } from '@/components/Overlay'
import { Bar, ProviderTag } from '@/components/ProviderHealth'
import { Timeline, type TimelineItem } from '@/components/Timeline'
import { fmtDateTime, fmtPct, fmtTime, humanize } from '@/lib/format'
import { PROVIDER_COLOR } from '@/lib/providers'
import { PROVIDER_IDS, type Incident, type IncidentTimelineEntry } from '@/types'

const KIND_TONE: Record<IncidentTimelineEntry['kind'], TimelineItem['tone']> = {
  DETECTION: 'err', ACTION: 'info', STATE: 'warn', RECOVERY: 'ok', RESOLUTION: 'ok',
}

export function IncidentDrawer({ incident: i, onClose }: { incident: Incident | null; onClose: () => void }) {
  return (
    <SideDrawer open={!!i} onClose={onClose} title={i?.id ?? 'Incident'} subtitle={i ? humanize(i.type) : undefined}>
      {i && (
        <div className="space-y-4 p-4">
          <p className="text-[13px] leading-snug text-fg">{i.summary}</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            <Metric label="State" value={<StatusBadge status={i.state} />} />
            <Metric label="Severity" value={<SeverityBadge severity={i.severity} />} />
            <Metric label="Affected provider" value={<ProviderTag id={i.provider} />} />
            <Metric label="Started" value={fmtDateTime(i.startedAt)} sub={<Ago iso={i.startedAt} />} />
            <Metric label={i.resolvedAt ? 'Resolved' : 'Open for'} value={i.resolvedAt ? fmtDateTime(i.resolvedAt) : <Duration from={i.startedAt} to={null} />} />
            <Metric label="Duration" value={<Duration from={i.startedAt} to={i.resolvedAt} />} />
          </div>

          <section className="border-t border-line pt-3">
            <h3 className="eyebrow mb-1">Trigger</h3>
            <p className="text-[12.5px] text-fg">{i.trigger}</p>
          </section>
          <section className="border-t border-line pt-3">
            <h3 className="eyebrow mb-1">Automated response</h3>
            <p className="text-[12.5px] text-fg">{i.automatedResponse}</p>
            <p className="mt-0.5 text-[11.5px] text-fg-3">Action: {i.actionTaken}</p>
          </section>

          <section className="border-t border-line pt-3">
            <h3 className="eyebrow mb-2">Traffic redistribution</h3>
            <div className="space-y-2">
              {PROVIDER_IDS.map((id) => (
                <div key={id} className="grid grid-cols-[84px_1fr_104px] items-center gap-2 text-[12px]">
                  <ProviderTag id={id} />
                  <div className="space-y-1">
                    <Bar value={i.trafficBefore[id] ?? 0} color="var(--line-strong)" label={`${id} share at incident start`} />
                    <Bar value={i.trafficNow[id] ?? 0} color={PROVIDER_COLOR[id]} label={`${id} share now`} />
                  </div>
                  <span className="text-right text-fg-2">{fmtPct(i.trafficBefore[id] ?? 0, 0)} → <span className="font-semibold text-fg">{fmtPct(i.trafficNow[id] ?? 0, 0)}</span></span>
                </div>
              ))}
            </div>
            <p className="mt-1 text-[11px] text-fg-3">Grey: share when the incident began. Colour: current share{i.resolvedAt ? ' at resolution' : ''}.</p>
          </section>

          <section className="border-t border-line pt-3">
            <h3 className="eyebrow mb-1.5">Recovery checks</h3>
            <ul className="space-y-1">
              {i.recoveryChecks.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-[12px]">
                  {c.passed ? <Check size={13} className="text-ok" aria-label="Passed" /> : <Circle size={13} className="text-fg-3" aria-label="Pending" />}
                  <span className={c.passed ? 'text-fg' : 'text-fg-3'}>{c.label}</span>
                  {c.at && <span className="mono ml-auto text-[11px] text-fg-3">{fmtTime(c.at)}</span>}
                </li>
              ))}
            </ul>
          </section>

          <section className="border-t border-line pt-3">
            <h3 className="eyebrow mb-2">Timeline</h3>
            <Timeline items={i.timeline.map((t, n) => ({ key: `${t.at}-${n}`, at: t.at, title: t.title, detail: t.detail, tone: KIND_TONE[t.kind] }))} />
          </section>

          {i.resolution && (
            <section className="border-t border-line pt-3">
              <h3 className="eyebrow mb-1">Resolution</h3>
              <p className="text-[12.5px] text-fg">{i.resolution}</p>
            </section>
          )}
        </div>
      )}
    </SideDrawer>
  )
}
