import { fmtAgo, fmtDateTime, fmtDuration } from '@/lib/format'
import { useNow } from '@/lib/useNow'

/** Relative timestamp that keeps ticking; the absolute time is available on hover. */
export function Ago({ iso }: { iso: string | null | undefined }) {
  const now = useNow()
  if (!iso) return <span className="text-fg-3">—</span>
  return <time dateTime={iso} title={fmtDateTime(iso)}>{fmtAgo(iso, now)}</time>
}

/** Live duration for open items, fixed duration once closed. */
export function Duration({ from, to }: { from: string; to: string | null }) {
  const now = useNow()
  return <span>{fmtDuration(from, to, now)}</span>
}
