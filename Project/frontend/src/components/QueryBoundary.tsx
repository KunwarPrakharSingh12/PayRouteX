import type { UseQueryResult } from '@tanstack/react-query'
import { Clock, WifiOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { config } from '@/lib/config'
import { fmtTime } from '@/lib/format'
import { useNow } from '@/lib/useNow'
import { Button } from './Button'
import { EmptyState, ErrorState, SkeletonRows } from './states'

/** Banner shown above data that is still displayed but may no longer reflect the backend. */
export function StaleNotice({ query }: { query: Pick<UseQueryResult, 'isError' | 'dataUpdatedAt' | 'refetch' | 'isFetching'> }) {
  const now = useNow()
  const age = now - query.dataUpdatedAt
  const stale = query.isError || age > config.staleAfterMs
  if (!stale || !query.dataUpdatedAt) return null
  const Icon = query.isError ? WifiOff : Clock
  return (
    <div role="status" className="flex items-center gap-2 border-b border-warn/30 bg-warn-bg px-3 py-1.5 text-[11.5px] text-warn">
      <Icon size={13} aria-hidden />
      <span className="min-w-0 flex-1">
        {query.isError ? 'Backend unavailable. ' : 'No recent updates. '}
        Showing stale data from {fmtTime(new Date(query.dataUpdatedAt).toISOString())} ({Math.round(age / 1000)}s old).
      </span>
      <Button size="sm" variant="ghost" onClick={() => void query.refetch()} disabled={query.isFetching}>
        {query.isFetching ? 'Retrying…' : 'Retry now'}
      </Button>
    </div>
  )
}

interface Props<T> {
  query: UseQueryResult<T>
  children: (data: T) => ReactNode
  isEmpty?: (data: T) => boolean
  empty?: ReactNode
  skeleton?: ReactNode
}

/** Renders the loading, error, empty, stale and success states of a query uniformly. */
export function QueryBoundary<T>({ query, children, isEmpty, empty, skeleton }: Props<T>) {
  if (query.data === undefined) {
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
    return (
      <>
        {query.failureCount > 0 && (
          <div role="status" className="px-3 pt-2 text-[11.5px] text-warn">Backend not responding. Retrying (attempt {query.failureCount + 1})…</div>
        )}
        {skeleton ?? <SkeletonRows />}
      </>
    )
  }
  return (
    <>
      <StaleNotice query={query} />
      {isEmpty?.(query.data) ? (empty ?? <EmptyState title="No data" />) : children(query.data)}
    </>
  )
}
