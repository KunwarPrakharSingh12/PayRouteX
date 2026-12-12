import { BookOpen, ChevronsUpDown, Moon, Settings2, Sun, User } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Popover } from '@/components/Popover'
import { useTheme } from '@/hooks/useTheme'

const ITEM = 'flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] text-fg hover:bg-surface-2'

export function AccountMenu() {
  const { theme, toggle } = useTheme()
  return (
    <Popover
      align="left"
      className="bottom-full top-auto mb-1 w-52"
      trigger={({ open, toggle: t, id }) => (
        <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={t} className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left hover:bg-surface-3">
          <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-surface-3 text-fg-2"><User size={13} /></span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[12px] font-medium text-fg">Operator</span>
            <span className="block truncate text-[10.5px] text-fg-3">Operations console</span>
          </span>
          <ChevronsUpDown size={12} className="text-fg-3" aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <div role="menu" className="py-1">
          <button role="menuitem" type="button" className={ITEM} onClick={() => { toggle(); close() }}>
            {theme === 'dark' ? <Sun size={13} aria-hidden /> : <Moon size={13} aria-hidden />}
            {theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          </button>
          <Link role="menuitem" to="/environment" className={ITEM} onClick={close}><Settings2 size={13} aria-hidden /> Environment</Link>
          <Link role="menuitem" to="/docs" className={ITEM} onClick={close}><BookOpen size={13} aria-hidden /> Documentation</Link>
        </div>
      )}
    </Popover>
  )
}
