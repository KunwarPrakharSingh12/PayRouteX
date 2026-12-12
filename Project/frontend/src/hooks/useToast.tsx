import { CheckCircle2, AlertCircle, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface Toast {
  id: number
  tone: 'ok' | 'err'
  message: string
}

interface ToastApi {
  success: (message: string) => void
  error: (message: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)
const TOAST_MS = 4500
let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const push = useCallback(
    (tone: Toast['tone'], message: string) => {
      const id = nextId++
      setToasts((t) => [...t.slice(-3), { id, tone, message }])
      setTimeout(() => dismiss(id), TOAST_MS)
    },
    [dismiss],
  )
  const api = useMemo<ToastApi>(() => ({ success: (m) => push('ok', m), error: (m) => push('err', m) }), [push])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} role={t.tone === 'err' ? 'alert' : 'status'} className={cn('anim-fade-up pointer-events-auto flex items-start gap-2 rounded-md border bg-surface px-3 py-2 text-[12px] shadow-lg', t.tone === 'ok' ? 'border-ok/40' : 'border-err/40')}>
            {t.tone === 'ok' ? <CheckCircle2 size={14} className="mt-px shrink-0 text-ok" aria-hidden /> : <AlertCircle size={14} className="mt-px shrink-0 text-err" aria-hidden />}
            <span className="min-w-0 flex-1 text-fg">{t.message}</span>
            <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)} className="text-fg-3 hover:text-fg"><X size={12} aria-hidden /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
