import type { Currency, ProviderId } from '@/types'

const int = new Intl.NumberFormat('en-IN')

export const fmtInt = (n: number) => int.format(Math.round(n))

export function fmtCompact(n: number): string {
  const abs = Math.abs(n)
  if (abs >= 1e7) return `${(n / 1e7).toFixed(2)}Cr`
  if (abs >= 1e5) return `${(n / 1e5).toFixed(2)}L`
  if (abs >= 1e3) return `${(n / 1e3).toFixed(1)}K`
  return String(Math.round(n))
}

export const fmtPct = (ratio: number, digits = 2) => `${(ratio * 100).toFixed(digits)}%`
export const fmtMs = (ms: number) => `${Math.round(ms).toLocaleString('en-IN')} ms`

const CURRENCY_SYMBOL: Record<Currency, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
  SGD: 'S$',
}

export const fmtMoney = (amount: number, currency: Currency) =>
  `${CURRENCY_SYMBOL[currency]}${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const fmtInr = (amount: number) => `₹${fmtCompact(amount)}`

export function fmtTime(iso: string | null | undefined, withMs = false): string {
  if (!iso) return '—'
  const d = new Date(iso)
  const base = d.toLocaleTimeString('en-GB', { hour12: false })
  return withMs ? `${base}.${String(d.getMilliseconds()).padStart(3, '0')}` : base
}

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} ${fmtTime(iso)}`
}

export function fmtDuration(fromIso: string, toIso: string | null, now = Date.now()): string {
  const ms = (toIso ? new Date(toIso).getTime() : now) - new Date(fromIso).getTime()
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${s % 60}s`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

export function fmtAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (s < 5) return 'just now'
  if (s < 60) return `${s}s ago`
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  return `${Math.floor(s / 3600)}h ago`
}

export const providerLabel = (id: ProviderId | null) => (id ? `Provider ${id.slice(-1)}` : '—')
const ACRONYMS = new Set(['UPI', 'API'])

export const humanize = (s: string) =>
  s
    .split('_')
    .map((w) => (ACRONYMS.has(w) ? w : w.charAt(0) + w.slice(1).toLowerCase()))
    .join(' ')
