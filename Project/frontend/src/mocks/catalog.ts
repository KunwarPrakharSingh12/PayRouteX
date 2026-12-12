import type { Currency, PaymentMethod, ProviderConfig, ProviderId, RoutingWeights } from '@/types'

/** Synthetic sandbox providers. No real payment network is contacted. */
export const PROVIDER_BASELINES: Record<ProviderId, { name: string; capacityRps: number; config: ProviderConfig }> = {
  'PROV-A': {
    name: 'Provider A',
    capacityRps: 10,
    config: { successRate: 99.2, latencyMs: 120, failureRate: 0, timeoutRate: 0.2, rateLimitRps: 0, loadPct: 0, outage: false },
  },
  'PROV-B': {
    name: 'Provider B',
    capacityRps: 8,
    config: { successRate: 98.6, latencyMs: 180, failureRate: 0, timeoutRate: 0.3, rateLimitRps: 0, loadPct: 0, outage: false },
  },
  'PROV-C': {
    name: 'Provider C',
    capacityRps: 6,
    config: { successRate: 97.8, latencyMs: 240, failureRate: 0, timeoutRate: 0.4, rateLimitRps: 0, loadPct: 0, outage: false },
  },
}

export const DEFAULT_WEIGHTS: RoutingWeights = { success: 0.4, latency: 0.3, health: 0.2, load: 0.1, degradedPenalty: 0.8 }

/** Per-attempt timeout enforced by the orchestrator. */
export const ATTEMPT_TIMEOUT_MS = 3000
export const MAX_ATTEMPTS = 3
/** Sliding window used for live provider metrics. */
export const METRIC_WINDOW_MS = 20_000
export const RETENTION_TICKS = 900
export const MAX_PAYMENTS = 6000

export const MERCHANTS = [
  'Northwind Grocers', 'Kestrel Air', 'Lumen Pharmacy', 'Harbor & Pine Books', 'Quillfeather Stationers',
  'Meridian Cabs', 'Saffron Table', 'Orbit Streaming', 'Tidewater Outfitters', 'Brightpath Learning',
  'Ironleaf Hardware', 'Copperline Energy', 'Marigold Stays', 'Vantage Telecom', 'Palmetto Fresh',
]

export const CURRENCY_MIX: { currency: Currency; weight: number; median: number; toInr: number }[] = [
  { currency: 'INR', weight: 0.56, median: 1450, toInr: 1 },
  { currency: 'USD', weight: 0.14, median: 38, toInr: 83.4 },
  { currency: 'EUR', weight: 0.08, median: 34, toInr: 90.1 },
  { currency: 'GBP', weight: 0.06, median: 29, toInr: 105.6 },
  { currency: 'AED', weight: 0.08, median: 140, toInr: 22.7 },
  { currency: 'SGD', weight: 0.08, median: 46, toInr: 61.8 },
]

export const toInr = (amount: number, currency: Currency) =>
  amount * (CURRENCY_MIX.find((c) => c.currency === currency)?.toInr ?? 1)

export const METHODS_INR: [PaymentMethod, number][] = [['UPI', 0.5], ['CARD', 0.3], ['NET_BANKING', 0.12], ['WALLET', 0.08]]
export const METHODS_FX: [PaymentMethod, number][] = [['CARD', 0.8], ['WALLET', 0.15], ['NET_BANKING', 0.05]]

export const PROVIDER_ERROR_CODES = ['UPSTREAM_502', 'PROCESSING_ERROR', 'ISSUER_UNAVAILABLE', 'RISK_ENGINE_ERROR']
