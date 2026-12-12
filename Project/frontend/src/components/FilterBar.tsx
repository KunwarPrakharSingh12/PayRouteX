import { Search, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'

interface FilterBarProps {
  search?: { value: string; onChange: (v: string) => void; placeholder: string }
  children?: ReactNode
  onReset?: () => void
  dirty?: boolean
}

export function FilterBar({ search, children, onReset, dirty }: FilterBarProps) {
  return (
    <div role="search" className="flex flex-wrap items-end gap-2 border-b border-line bg-surface-2 px-3 py-2">
      {search && (
        <div className="flex min-w-[200px] flex-1 flex-col gap-1">
          <label htmlFor="filter-search" className="eyebrow">Search</label>
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden />
            <input
              id="filter-search"
              type="search"
              value={search.value}
              placeholder={search.placeholder}
              onChange={(e) => search.onChange(e.target.value)}
              className="h-7 w-full rounded-sm border border-line-strong bg-surface pl-7 pr-2 text-[12px] text-fg placeholder:text-fg-3"
            />
          </div>
        </div>
      )}
      {children}
      {onReset && (
        <Button size="sm" variant="ghost" onClick={onReset} disabled={!dirty} className="mb-0.5">
          <X size={12} aria-hidden /> Clear
        </Button>
      )}
    </div>
  )
}
