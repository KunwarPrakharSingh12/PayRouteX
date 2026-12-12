import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

interface OverlayProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

/** Native <dialog> gives focus trapping, Escape handling and focus restoration. */
function OverlayShell({ open, onClose, title, subtitle, children, footer, variant }: OverlayProps & { variant: 'drawer' | 'modal' }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog ref={ref} className="overlay" aria-label={title} onClose={onClose} onCancel={onClose}>
      {open && (
        <div
          className={cn('flex h-full', variant === 'drawer' ? 'justify-end' : 'items-center justify-center p-4')}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <div
            className={cn(
              'flex min-h-0 flex-col bg-surface text-fg',
              variant === 'drawer'
                ? 'anim-slide h-full w-[min(760px,100vw)] border-l border-line-strong shadow-2xl'
                : 'anim-fade-up max-h-full w-[min(480px,100%)] rounded-md border border-line-strong shadow-2xl',
            )}
          >
            <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-[14px] font-semibold">{title}</h2>
                {subtitle && <div className="mt-0.5 text-[11.5px] text-fg-3">{subtitle}</div>}
              </div>
              <Button variant="ghost" size="sm" aria-label="Close" onClick={onClose}>
                <X size={14} aria-hidden />
              </Button>
            </header>
            <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">{children}</div>
            {footer && <footer className="flex justify-end gap-2 border-t border-line px-4 py-2.5">{footer}</footer>}
          </div>
        </div>
      )}
    </dialog>
  )
}

export const SideDrawer = (p: OverlayProps) => <OverlayShell {...p} variant="drawer" />
export const Modal = (p: OverlayProps) => <OverlayShell {...p} variant="modal" />
