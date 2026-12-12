import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { config } from '@/lib/config'
import { ApiError } from '@/services/api'
import { Button } from './Button'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('anim-pulse rounded-xs bg-surface-3', className)} />
}

export function SkeletonRows({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn('space-y-2 p-3', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-5 w-full" />
      ))}
    </div>
  )
}

export function EmptyState({ title, hint, action, icon }: { title: string; hint?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 px-4 py-10 text-center">
      <div className="text-fg-3">{icon ?? <Inbox size={20} aria-hidden />}</div>
      <div className="text-[13px] font-medium text-fg">{title}</div>
      {hint && <div className="max-w-sm text-[12px] text-fg-3">{hint}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Statuses a reverse proxy returns when the upstream API is not answering. */
const GATEWAY_ERRORS = [502, 503, 504]

function describeError(error: unknown): { title: string; detail: string } {
  if (error instanceof ApiError) {
    const gatewayDown = error.status !== null && GATEWAY_ERRORS.includes(error.status)
    if (error.kind === 'network' || error.kind === 'timeout' || gatewayDown) {
      return {
        title: error.kind === 'timeout' ? 'The PayRouteX API timed out' : 'Cannot reach the PayRouteX API',
        detail: `${error.message}. The console is in ${config.dataMode} mode and will not substitute generated data. Check that the backend is running${config.apiBaseUrl ? ` at ${config.apiBaseUrl}` : ' and that /api is routed to it'}.`,
      }
    }
    return { title: error.status ? `API error ${error.status}` : 'API error', detail: error.message }
  }
  return { title: 'Unexpected error', detail: error instanceof Error ? error.message : String(error) }
}

export function ErrorState({ error, onRetry, retrying, compact }: { error: unknown; onRetry?: () => void; retrying?: boolean; compact?: boolean }) {
  const { title, detail } = describeError(error)
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center gap-1 px-4 text-center', compact ? 'py-6' : 'py-12')}>
      <AlertTriangle size={20} className="text-err" aria-hidden />
      <div className="text-[13px] font-semibold text-fg">{title}</div>
      <div className="max-w-md text-[12px] text-fg-3">{detail}</div>
      {onRetry && (
        <Button size="sm" className="mt-2" onClick={onRetry} disabled={retrying}>
          <RefreshCw size={12} className={retrying ? 'animate-spin' : undefined} aria-hidden />
          {retrying ? 'Retrying…' : 'Retry'}
        </Button>
      )}
    </div>
  )
}
