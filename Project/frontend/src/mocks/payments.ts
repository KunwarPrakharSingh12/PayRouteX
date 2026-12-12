import type {
  AttemptStatus, AuditEntry, CreatePaymentRequest, LifecycleStep, PaymentAttempt, ProviderId, RoutingDecision,
  RoutingScoreRow,
} from '@/types'
import { ATTEMPT_TIMEOUT_MS, CURRENCY_MIX, MAX_ATTEMPTS, MAX_PAYMENTS, MERCHANTS, METHODS_FX, METHODS_INR, PROVIDER_ERROR_CODES, toInr } from './catalog'
import { currentLoad } from './metrics'
import { between, hex, logNormal, pick, rand, weighted } from './rng'
import { scoreProviders, selectProvider, selectionReason } from './routing'
import type { Bucket, EngineState, PaymentRecord, ProviderRuntime } from './state'

const iso = (ms: number) => new Date(ms).toISOString()

interface AttemptOutcome {
  status: AttemptStatus
  latencyMs: number
  errorCode: string | null
}

/** Simulate one request against a provider sandbox using its current configuration. */
export function simulateAttempt(p: ProviderRuntime, attemptsThisTick: number): AttemptOutcome {
  const c = p.config
  if (c.rateLimitRps > 0 && attemptsThisTick >= c.rateLimitRps) {
    return { status: 'RATE_LIMITED', latencyMs: Math.round(between(12, 40)), errorCode: 'RATE_LIMITED_429' }
  }
  if (c.outage) {
    return rand() < 0.8
      ? { status: 'TIMEOUT', latencyMs: ATTEMPT_TIMEOUT_MS, errorCode: 'GATEWAY_TIMEOUT' }
      : { status: 'FAILED', latencyMs: Math.round(between(30, 90)), errorCode: 'UPSTREAM_503' }
  }
  const load = currentLoad(p)
  const mean = c.latencyMs * (1 + 1.2 * Math.max(0, load - 0.7))
  const sample = mean * between(0.6, 1.4) * (rand() < 0.04 ? 2.4 : 1)
  if (rand() < c.timeoutRate / 100 || sample >= ATTEMPT_TIMEOUT_MS) {
    return { status: 'TIMEOUT', latencyMs: ATTEMPT_TIMEOUT_MS, errorCode: 'PROVIDER_TIMEOUT' }
  }
  const failP = Math.min(0.98, 1 - c.successRate / 100 + c.failureRate / 100)
  if (rand() < failP) {
    return { status: 'FAILED', latencyMs: Math.round(sample * 0.6), errorCode: pick(PROVIDER_ERROR_CODES) }
  }
  return { status: 'SUCCESS', latencyMs: Math.round(sample), errorCode: null }
}

export function recordAttempt(s: EngineState, p: ProviderRuntime, o: AttemptOutcome, bucket: Bucket) {
  const ok = o.status === 'SUCCESS'
  const timeout = o.status === 'TIMEOUT'
  p.window.push({ t: s.clock, ok, timeout, latency: o.latencyMs })
  p.recentAttempts.push(s.clock)
  p.consecutiveFailures = ok ? 0 : p.consecutiveFailures + 1
  const b = bucket.per[p.id]
  b.req++
  b.lats.push(o.latencyMs)
  if (ok) b.ok++
  else b.fail++
  if (timeout) b.timeout++
  if (o.status === 'RATE_LIMITED') b.rateLimited++
}

function newPaymentId(s: EngineState): string {
  let id = `PAY-${hex(8)}`
  while (s.paymentIndex.has(id)) id = `PAY-${hex(8)}`
  return id
}

export function randomPaymentRequest(): CreatePaymentRequest {
  const cur = weighted(CURRENCY_MIX.map((c) => [c, c.weight] as const))
  const amount = Math.max(1, Math.round(logNormal(cur.median, 0.9) * 100) / 100)
  const method = weighted(cur.currency === 'INR' ? METHODS_INR : METHODS_FX)
  return { merchant: pick(MERCHANTS), amount, currency: cur.currency, method }
}

/** Route and execute one payment (with up to MAX_ATTEMPTS fallbacks) and register it. */
export function processPayment(s: EngineState, req: CreatePaymentRequest, createdAt: number, bucket: Bucket, actor = 'orchestrator'): PaymentRecord {
  const id = newPaymentId(s)
  const rows = scoreProviders(s)
  const tried: ProviderId[] = []
  const attemptLog: PaymentAttempt[] = []
  let cursor = createdAt + Math.round(between(8, 22)) // validation
  let decision: RoutingDecision | null = null
  let finalProvider: ProviderId | null = null
  let lastStatus: AttemptStatus | null = null
  const lifecycle: LifecycleStep[] = [
    { key: 'received', label: 'Request received', at: iso(createdAt), status: 'OK', detail: `${req.method.replace('_', ' ')} · ${req.currency} ${req.amount.toFixed(2)} from ${req.merchant}` },
    { key: 'validation', label: 'Validation', at: iso(cursor), status: 'OK', detail: 'Schema, amount and merchant checks passed' },
  ]
  const snapshot = (r: RoutingScoreRow[]): RoutingScoreRow[] => r.map((x) => ({ ...x }))

  for (let n = 1; n <= MAX_ATTEMPTS; n++) {
    const chosen = selectProvider(rows, tried)
    const retry = n > 1
    if (!decision) {
      decision = {
        id: `RTE-${hex(6)}`, paymentId: id, at: iso(cursor), selected: chosen?.provider ?? null,
        reason: selectionReason(rows, chosen, false), weights: { ...s.weights }, scores: snapshot(rows),
      }
    }
    lifecycle.push({
      key: `select-${n}`, label: retry ? 'Fallback provider selection' : 'Provider selection', at: iso(cursor),
      status: chosen ? 'OK' : 'FAIL', detail: selectionReason(rows, chosen, retry),
    })
    if (!chosen) break
    tried.push(chosen.provider)
    const p = s.providers[chosen.provider]
    const outcome = simulateAttempt(p, bucket.per[p.id].req)
    recordAttempt(s, p, outcome, bucket)
    if (outcome.status !== 'SUCCESS') {
      p.errors.push({ at: iso(cursor), paymentId: id, code: outcome.errorCode ?? 'UNKNOWN', latencyMs: outcome.latencyMs })
      if (p.errors.length > 80) p.errors.shift()
    }
    attemptLog.push({ attempt: n, provider: chosen.provider, status: outcome.status, latencyMs: outcome.latencyMs, errorCode: outcome.errorCode, startedAt: iso(cursor) })
    lifecycle.push({ key: `attempt-${n}`, label: `Provider attempt ${n}`, at: iso(cursor), status: 'OK', detail: `Dispatched to ${chosen.provider}` })
    cursor += outcome.latencyMs
    lastStatus = outcome.status
    lifecycle.push({
      key: `response-${n}`, label: 'Provider response', at: iso(cursor), status: outcome.status === 'SUCCESS' ? 'OK' : 'FAIL',
      detail: outcome.status === 'SUCCESS'
        ? `${chosen.provider} approved in ${outcome.latencyMs} ms`
        : `${chosen.provider} ${outcome.status}${outcome.errorCode ? ` (${outcome.errorCode})` : ''} after ${outcome.latencyMs} ms`,
    })
    finalProvider = chosen.provider
    if (outcome.status === 'SUCCESS') break
    if (n < MAX_ATTEMPTS && selectProvider(rows, tried)) {
      cursor += 40
      lifecycle.push({ key: `retry-${n}`, label: 'Retry / fallback', at: iso(cursor), status: 'WARN', detail: 'Re-routing to the next eligible provider' })
    }
  }

  const success = lastStatus === 'SUCCESS'
  const finalStatus: PaymentRecord['finalStatus'] = success
    ? attemptLog.length > 1 ? 'FALLBACK' : 'SUCCESS'
    : lastStatus === 'TIMEOUT' ? 'TIMEOUT' : 'FAILED'
  const completedAt = cursor + Math.round(between(4, 12))
  lifecycle.push({
    key: 'completed', label: success ? 'Completed' : 'Failed', at: iso(completedAt), status: success ? 'OK' : 'FAIL',
    detail: success ? `Settled via ${finalProvider}` : attemptLog.length ? 'All attempts exhausted' : 'No eligible provider available',
  })
  lifecycle.push({ key: 'event', label: 'Event published', at: iso(completedAt + 6), status: 'OK', detail: `payments.${success ? 'completed' : 'failed'} published to event pipeline` })

  const audit: AuditEntry[] = [
    { at: iso(createdAt), actor, action: 'PAYMENT_CREATED' },
    { at: decision?.at ?? iso(createdAt), actor: 'routing-engine', action: `ROUTING_DECISION ${decision?.id ?? ''}`.trim() },
    ...attemptLog.map((a) => ({ at: a.startedAt, actor: 'provider-layer', action: `ATTEMPT_${a.attempt}_${a.status} ${a.provider}` })),
    { at: iso(completedAt), actor: 'orchestrator', action: `PAYMENT_${finalStatus}` },
  ]

  const record: PaymentRecord = {
    base: {
      id, merchant: req.merchant, amount: req.amount, currency: req.currency, method: req.method,
      provider: finalProvider, latencyMs: completedAt - createdAt, attempts: attemptLog.length,
      createdAt: iso(createdAt), completedAt: iso(completedAt),
    },
    finalStatus,
    attemptLog,
    routing: decision ?? { id: `RTE-${hex(6)}`, paymentId: id, at: iso(createdAt), selected: null, reason: 'No eligible provider', weights: { ...s.weights }, scores: snapshot(rows) },
    lifecycle,
    audit,
  }
  s.payments.push(record)
  s.paymentIndex.set(id, record)
  if (s.payments.length > MAX_PAYMENTS) {
    const old = s.payments.splice(0, s.payments.length - MAX_PAYMENTS)
    for (const o of old) s.paymentIndex.delete(o.base.id)
  }
  bucket.txn.n++
  if (success) bucket.txn.ok++
  bucket.txn.lats.push(completedAt - createdAt)
  bucket.txn.volumeInr += toInr(req.amount, req.currency)
  return record
}
