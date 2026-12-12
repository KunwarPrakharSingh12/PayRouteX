import { useState } from 'react'
import { Button } from '@/components/Button'
import { Slider } from '@/components/controls'
import { useToast } from '@/hooks/useToast'
import type { RoutingWeights } from '@/types'
import { useUpdateWeights } from './queries'

/** Reference weights from the PayRouteX routing model. */
export const REFERENCE_WEIGHTS: RoutingWeights = { success: 0.4, latency: 0.3, health: 0.2, load: 0.1, degradedPenalty: 0.8 }

const WEIGHT_KEYS = ['success', 'latency', 'health', 'load'] as const
const LABELS: Record<(typeof WEIGHT_KEYS)[number], string> = { success: 'Success rate', latency: 'Latency score', health: 'Provider health', load: 'Load score' }
const SUM_TOLERANCE = 0.005

export function PolicyEditor({ current }: { current: RoutingWeights }) {
  const [draft, setDraft] = useState<RoutingWeights | null>(null)
  const update = useUpdateWeights()
  const toast = useToast()
  const w = draft ?? current
  const sum = WEIGHT_KEYS.reduce((a, k) => a + w[k], 0)
  const valid = Math.abs(sum - 1) <= SUM_TOLERANCE

  const normalize = () => {
    const f = 1 / (sum || 1)
    setDraft({ ...w, ...Object.fromEntries(WEIGHT_KEYS.map((k) => [k, Math.round(w[k] * f * 100) / 100])) } as RoutingWeights)
  }

  return (
    <div className="space-y-3">
      <div className="font-mono text-[11.5px] leading-relaxed text-fg-2">
        score = {w.success.toFixed(2)}×success + {w.latency.toFixed(2)}×latency + {w.health.toFixed(2)}×health + {w.load.toFixed(2)}×load
        <br />
        DEGRADED providers: score × {w.degradedPenalty.toFixed(2)} · DOWN providers: excluded
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {WEIGHT_KEYS.map((k) => (
          <Slider key={k} label={`Weight: ${LABELS[k]}`} min={0} max={1} step={0.05} value={Math.round(w[k] * 100) / 100} onChange={(v) => setDraft({ ...w, [k]: v })} />
        ))}
        <Slider label="Degraded penalty (multiplier)" min={0.1} max={1} step={0.05} value={w.degradedPenalty} onChange={(v) => setDraft({ ...w, degradedPenalty: v })} />
      </div>
      <div className={`text-[12px] ${valid ? 'text-fg-3' : 'text-err'}`} role="status">
        Weights sum to {sum.toFixed(2)} {valid ? '' : '— must equal 1.00'}
        {!valid && <Button size="sm" variant="ghost" className="ml-2" onClick={normalize}>Normalise</Button>}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        <Button
          variant="primary"
          disabled={!draft || !valid || update.isPending}
          onClick={() =>
            draft &&
            update.mutate(draft, {
              onSuccess: () => { toast.success('Routing policy updated'); setDraft(null) },
              onError: (e) => toast.error(`Policy update failed: ${e.message}`),
            })
          }
        >
          {update.isPending ? 'Applying…' : 'Apply policy'}
        </Button>
        <Button variant="ghost" disabled={!draft} onClick={() => setDraft(null)}>Discard</Button>
        <Button variant="ghost" onClick={() => setDraft({ ...REFERENCE_WEIGHTS })}>Load reference weights</Button>
      </div>
    </div>
  )
}
