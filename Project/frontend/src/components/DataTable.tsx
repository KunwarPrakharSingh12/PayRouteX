import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react'
import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { fmtInt } from '@/lib/format'
import { Button } from './Button'
import { EmptyState } from './states'

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  /** Sort key sent to onSortChange; omit for non-sortable columns. */
  sortKey?: string
  align?: 'left' | 'right'
  className?: string
  /** Hide below the given breakpoint to condense the table on narrow screens. */
  hideBelow?: 'md' | 'lg' | 'xl'
}

export interface SortState {
  key: string
  dir: 'asc' | 'desc'
}

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  caption: string
  sort?: SortState
  onSortChange?: (sort: SortState) => void
  onRowClick?: (row: T) => void
  selectedKey?: string | null
  pagination?: PaginationProps
  empty?: ReactNode
  /** Dims the table while a new page or filter result is loading. */
  busy?: boolean
  rowClassName?: (row: T) => string | undefined
}

const HIDE: Record<NonNullable<Column<unknown>['hideBelow']>, string> = {
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell',
}

export function DataTable<T>({ columns, rows, rowKey, caption, sort, onSortChange, onRowClick, selectedKey, pagination, empty, busy, rowClassName }: DataTableProps<T>) {
  const toggleSort = (c: Column<T>) => {
    if (!c.sortKey || !onSortChange) return
    onSortChange({ key: c.sortKey, dir: sort?.key === c.sortKey && sort.dir === 'desc' ? 'asc' : 'desc' })
  }

  const onRowKey = (e: KeyboardEvent<HTMLTableRowElement>, row: T) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onRowClick?.(row)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const sib = e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling
      ;(sib as HTMLElement | null)?.focus()
    }
  }

  const pages = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize)) : 1

  return (
    <div>
      <div className={cn('scroll-thin overflow-x-auto transition-opacity', busy && 'opacity-60')}>
        <table className="w-full border-collapse text-[12px]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line bg-surface-2">
              {columns.map((c) => {
                const active = !!c.sortKey && sort?.key === c.sortKey
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={active ? (sort?.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn('whitespace-nowrap px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-fg-3', c.align === 'right' ? 'text-right' : 'text-left', c.hideBelow && HIDE[c.hideBelow])}
                  >
                    {c.sortKey && onSortChange ? (
                      <button type="button" onClick={() => toggleSort(c)} className={cn('inline-flex items-center gap-1 uppercase tracking-wide hover:text-fg', active && 'text-fg')}>
                        {c.header}
                        {active && (sort?.dir === 'asc' ? <ArrowUp size={11} aria-hidden /> : <ArrowDown size={11} aria-hidden />)}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const key = rowKey(row)
              return (
                <tr
                  key={key}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={onRowClick ? (e) => onRowKey(e, row) : undefined}
                  aria-selected={selectedKey === key || undefined}
                  className={cn(
                    'border-b border-line last:border-b-0',
                    onRowClick && 'cursor-pointer hover:bg-surface-2',
                    selectedKey === key && 'bg-accent-bg',
                    rowClassName?.(row),
                  )}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={cn('px-3 py-1.5 align-middle', c.align === 'right' && 'text-right', c.hideBelow && HIDE[c.hideBelow], c.className)}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && (empty ?? <EmptyState title="No results" hint="Nothing matches the current filters." />)}
      {pagination && pagination.total > 0 && (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5 text-[11.5px] text-fg-3">
          <span>
            {fmtInt((pagination.page - 1) * pagination.pageSize + 1)}–{fmtInt(Math.min(pagination.page * pagination.pageSize, pagination.total))} of {fmtInt(pagination.total)}
          </span>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" aria-label="Previous page" disabled={pagination.page <= 1} onClick={() => pagination.onPageChange(pagination.page - 1)}>
              <ChevronLeft size={13} aria-hidden />
            </Button>
            <span className="px-1">Page {pagination.page} of {pages}</span>
            <Button size="sm" variant="ghost" aria-label="Next page" disabled={pagination.page >= pages} onClick={() => pagination.onPageChange(pagination.page + 1)}>
              <ChevronRight size={13} aria-hidden />
            </Button>
          </div>
        </nav>
      )}
    </div>
  )
}
