import type {
  CreatePaymentRequest, HealthState, Overview, OverviewPoint, Payment, PaymentQuery, Provider, ProviderConfig,
  ProviderId, ProviderMetrics, RoutingDecisionSummary, RoutingSnapshot, RoutingWeights, Scenario, ServiceHealth,
  SimulateRequest, SimulationState, SystemHealth, TrafficRequest, Incident, IncidentQuery, Anomaly, AnomalyQuery,
  Page,
} from '@/types'
import { PROVIDER_IDS } from '@/types'
import { detectAnomalies } from './anomalies'
import { DEFAULT_WEIGHTS, PROVIDER_BASELINES, RETENTION_TICKS } from './catalog'
import { logEvent, iso, pct } from './events'
import { evaluateProvider } from './health'
import { updateIncidents } from './incidents'
import { bucketsInWindow, currentLoad, providerSeries } from './metrics'
import { percentile, rand } from './rng'
import { processPayment, randomPaymentRequest } from './payments'
import { preferredProvider, scoreProviders } from './routing'
import type { Bucket, EngineState, PaymentRecord, ProviderRuntime } from './state'

const BASE_RPS = 4
const MAX_CATCH_UP_TICKS = 120
const PROVIDER_STATS_WINDOW_MIN = 5
const SPARKLINE_STEP_SEC = 10

const clone = <T,>(v: T): T => structuredClone(v)

function newProvider(id: ProviderId): ProviderRuntime {
  const b = PROVIDER_BASELINES[id]
  const zero = { breach: 0, clear: 0 }
  return {
    id, name: b.name, capacityRps: b.capacityRps, baseline: { ...b.config }, config: { ...b.config },
    state: 'HEALTHY', healthScore: 0.98, window: [], consecutiveFailures: 0, lowHealthTicks: 0, highHealthTicks: 0,
    probeStreak: 0, recovering: false, ramp: 0, allocation: 1 / 3, load: 0, lastLoggedShare: 1 / 3, lastRampMilestone: 0,
    transitions: [], errors: [], incidentId: null, recentAttempts: [],
    breaches: { AVG_LATENCY: { ...zero }, P95_LATENCY: { ...zero }, FAILURE_RATE: { ...zero }, TIMEOUT_RATE: { ...zero }, REQUEST_VOLUME: { ...zero }, PROVIDER_ERRORS: { ...zero } },
  }
}

const emptyBucket = (t: number, s: EngineState): Bucket => ({
  t,
  txn: { n: 0, ok: 0, lats: [], volumeInr: 0 },
  per: Object.fromEntries(
    PROVIDER_IDS.map((id) => [id, { req: 0, ok: 0, fail: 0, timeout: 0, rateLimited: 0, lats: [] as number[], down: s.providers[id].state === 'DOWN' }]),
  ) as Bucket['per'],
})

function trafficThisTick(s: EngineState): number {
  if (!s.sim.running) return 0
  const wave = 1 + 0.3 * Math.sin(s.clock / 45000) + 0.1 * Math.sin(s.clock / 7000)
  const r = BASE_RPS * wave * s.sim.trafficMultiplier
  return Math.floor(r) + (rand() < r % 1 ? 1 : 0)
}

function runTick(s: EngineState) {
  s.clock += 1000
  const bucket = emptyBucket(s.clock, s)
  s.buckets.push(bucket)
  if (s.buckets.length > RETENTION_TICKS) s.buckets.shift()

  for (const id of PROVIDER_IDS) s.providers[id].load = currentLoad(s.providers[id])

  const n = trafficThisTick(s)
  for (let i = 0; i < n; i++) {
    processPayment(s, randomPaymentRequest(), s.clock - Math.round(rand() * 800), bucket)
  }

  for (const id of PROVIDER_IDS) evaluateProvider(s, s.providers[id])

  const rows = scoreProviders(s)
  for (const r of rows) {
    const p = s.providers[r.provider]
    p.allocation = r.trafficShare
    if (Math.abs(p.allocation - p.lastLoggedShare) >= 0.15) {
      logEvent(s, p.id, 'TRAFFIC', 'INFO', `${p.id} traffic share ${pct(p.lastLoggedShare)} → ${pct(p.allocation)}`)
      p.lastLoggedShare = p.allocation
    }
  }
  detectAnomalies(s)
  updateIncidents(s)
}

function createState(): EngineState {
  const providers = Object.fromEntries(PROVIDER_IDS.map((id) => [id, newProvider(id)])) as Record<ProviderId, ProviderRuntime>
  return {
    clock: Date.now() - RETENTION_TICKS * 1000,
    providers, weights: { ...DEFAULT_WEIGHTS }, buckets: [], payments: [], paymentIndex: new Map(),
    anomalies: [], incidents: [], events: [],
    sim: { running: true, trafficMultiplier: 1, activeScenario: null, scenarioProvider: null },
    counters: { incident: 0, anomaly: 0, event: 0 },
    backfilling: true,
  }
}

// ---- actions -----------------------------------------------------------

const clampCfg = (c: Partial<ProviderConfig>): Partial<ProviderConfig> => {
  const out = { ...c }
  const lim = (v: number | undefined, lo: number, hi: number) => (v === undefined ? undefined : Math.min(hi, Math.max(lo, v)))
  if (c.successRate !== undefined) out.successRate = lim(c.successRate, 0, 100)
  if (c.latencyMs !== undefined) out.latencyMs = lim(c.latencyMs, 10, 2500)
  if (c.failureRate !== undefined) out.failureRate = lim(c.failureRate, 0, 100)
  if (c.timeoutRate !== undefined) out.timeoutRate = lim(c.timeoutRate, 0, 100)
  if (c.rateLimitRps !== undefined) out.rateLimitRps = lim(c.rateLimitRps, 0, 50)
  if (c.loadPct !== undefined) out.loadPct = lim(c.loadPct, 0, 100)
  return out
}

function applySimulation(s: EngineState, id: ProviderId, req: SimulateRequest) {
  const p = s.providers[id]
  const b = p.baseline
  switch (req.action) {
    case 'UPDATE_CONFIG': {
      const patch = clampCfg(req.config ?? {})
      Object.assign(p.config, patch)
      logEvent(s, id, 'CONFIG', 'INFO', `${id} sandbox config updated: ${Object.entries(patch).map(([k, v]) => `${k}=${String(v)}`).join(', ')}`)
      break
    }
    case 'LATENCY_SPIKE':
      p.config.latencyMs = Math.min(2500, b.latencyMs * 8)
      logEvent(s, id, 'CONFIG', 'WARN', `Latency spike injected on ${id}: ${b.latencyMs} ms → ${p.config.latencyMs} ms`)
      break
    case 'HIGH_FAILURE_RATE':
      p.config.failureRate = 45
      logEvent(s, id, 'CONFIG', 'WARN', `Failure injection on ${id}: +45% request failures`)
      break
    case 'TIMEOUTS':
      p.config.timeoutRate = 40
      logEvent(s, id, 'CONFIG', 'WARN', `Timeout injection on ${id}: 40% of requests time out`)
      break
    case 'OUTAGE':
      p.config.outage = true
      logEvent(s, id, 'CONFIG', 'ERROR', `Outage injected on ${id}: all requests fail or time out`)
      break
    case 'RECOVER':
      p.config = { ...b }
      logEvent(s, id, 'CONFIG', 'OK', `${id} sandbox restored to baseline behaviour`)
      break
  }
}

const SCENARIO_ACTION: Record<Exclude<Scenario, 'NORMAL'>, SimulateRequest['action']> = {
  HIGH_FAILURE_RATE: 'HIGH_FAILURE_RATE',
  PROVIDER_TIMEOUT: 'TIMEOUTS',
  LATENCY_SPIKE: 'LATENCY_SPIKE',
  PROVIDER_OUTAGE: 'OUTAGE',
  PROVIDER_RECOVERY: 'RECOVER',
}

// ---- engine ------------------------------------------------------------

export class SimulationEngine {
  private s = createState()
  private listeners = new Set<() => void>()
  private lastWall = 0

  constructor() {
    this.backfill()
    this.s.backfilling = false
    this.lastWall = Date.now()
    setInterval(() => this.advance(), 1000)
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private advance() {
    const now = Date.now()
    const ticks = Math.min(MAX_CATCH_UP_TICKS, Math.floor((now - this.lastWall) / 1000))
    if (ticks < 1) return
    for (let i = 0; i < ticks; i++) runTick(this.s)
    this.lastWall += ticks * 1000
    this.s.clock = this.lastWall
    this.listeners.forEach((fn) => fn())
  }

  /** Pre-run history so charts, incidents and anomalies are populated from first paint. */
  private backfill() {
    const script: Record<number, () => void> = {
      130: () => applySimulation(this.s, 'PROV-C', { action: 'LATENCY_SPIKE' }),
      320: () => applySimulation(this.s, 'PROV-C', { action: 'RECOVER' }),
      560: () => applySimulation(this.s, 'PROV-B', { action: 'HIGH_FAILURE_RATE' }),
      660: () => applySimulation(this.s, 'PROV-B', { action: 'RECOVER' }),
    }
    for (let i = 0; i < RETENTION_TICKS; i++) {
      script[i]?.()
      runTick(this.s)
    }
  }

  // -- reads (all return detached copies) --

  private toPayment(rec: PaymentRecord, now: number, detail: boolean): Payment {
    const processing = new Date(rec.base.completedAt ?? 0).getTime() > now
    const p: Payment = { ...rec.base, status: processing ? 'PROCESSING' : rec.finalStatus, completedAt: processing ? null : rec.base.completedAt }
    if (detail) {
      p.attemptLog = rec.attemptLog.filter((a) => new Date(a.startedAt).getTime() <= now)
      p.routing = rec.routing
      p.lifecycle = rec.lifecycle.filter((l) => new Date(l.at).getTime() <= now)
      p.audit = rec.audit.filter((a) => new Date(a.at).getTime() <= now)
    }
    return p
  }

  listPayments(q: PaymentQuery): Page<Payment> {
    const now = Date.now()
    const search = q.search?.trim().toLowerCase()
    let rows = this.s.payments.map((r) => this.toPayment(r, now, false))
    rows = rows.filter((p) => {
      if (q.status && p.status !== q.status) return false
      if (q.provider && p.provider !== q.provider) return false
      if (q.method && p.method !== q.method) return false
      if (q.currency && p.currency !== q.currency) return false
      if (q.from && p.createdAt < q.from) return false
      if (q.to && p.createdAt > q.to) return false
      if (q.minAmount !== undefined && p.amount < q.minAmount) return false
      if (q.maxAmount !== undefined && p.amount > q.maxAmount) return false
      if (search && !p.id.toLowerCase().includes(search) && !p.merchant.toLowerCase().includes(search)) return false
      return true
    })
    const key = q.sort ?? 'createdAt'
    const dir = q.dir === 'asc' ? 1 : -1
    rows.sort((a, b) => {
      const av = a[key]
      const bv = b[key]
      return (av < bv ? -1 : av > bv ? 1 : 0) * dir
    })
    const pageSize = q.pageSize ?? 25
    const page = Math.max(1, q.page ?? 1)
    return { items: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize }
  }

  getPayment(id: string): Payment | null {
    const rec = this.s.paymentIndex.get(id)
    return rec ? clone(this.toPayment(rec, Date.now(), true)) : null
  }

  listDecisions(limit: number): RoutingDecisionSummary[] {
    return this.s.payments.slice(-limit).reverse().map((r) => ({
      id: r.routing.id,
      paymentId: r.routing.paymentId,
      at: r.routing.at,
      selected: r.routing.selected,
      reason: r.routing.reason,
      considered: r.routing.scores.filter((x) => x.eligible).map((x) => x.provider),
      excluded: r.routing.scores.filter((x) => !x.eligible).map((x) => x.provider),
    }))
  }

  routingSnapshot(): RoutingSnapshot {
    const scores = scoreProviders(this.s)
    return clone({ weights: this.s.weights, scores, preferred: preferredProvider(scores), evaluatedAt: iso(this.s.clock) })
  }

  setWeights(w: RoutingWeights): RoutingWeights {
    this.s.weights = { ...w }
    logEvent(this.s, null, 'ROUTING', 'INFO', `Routing weights updated: success ${w.success}, latency ${w.latency}, health ${w.health}, load ${w.load}, degraded ×${w.degradedPenalty}`)
    return { ...this.s.weights }
  }

  private toProvider(id: ProviderId): Provider {
    const p = this.s.providers[id]
    const recent = bucketsInWindow(this.s, PROVIDER_STATS_WINDOW_MIN)
    const all = bucketsInWindow(this.s, 15)
    let req = 0, fail = 0, to = 0
    for (const b of recent) {
      req += b.per[id].req
      fail += b.per[id].fail
      to += b.per[id].timeout
    }
    const up = all.filter((b) => !b.per[id].down).length
    const spark = providerSeries(this.s, id, PROVIDER_STATS_WINDOW_MIN, SPARKLINE_STEP_SEC)
    const live = this.liveMetrics(p)
    return {
      id, name: p.name, state: p.state, healthScore: p.healthScore,
      successRate: live.successRate, avgLatencyMs: live.avgLatency, p95LatencyMs: live.p95Latency,
      load: Math.min(1, p.load), trafficShare: p.allocation, availability: all.length ? up / all.length : 1,
      requests: req, failures: fail, timeouts: to, recovering: p.recovering, recoveryProgress: p.recovering ? p.ramp : p.state === 'DOWN' ? 0 : 1,
      lastTransition: p.transitions[p.transitions.length - 1] ?? null,
      config: { ...p.config }, baseline: { ...p.baseline },
      sparkline: {
        successRate: spark.map((x) => (x.requests ? x.successes / x.requests : 0)),
        latency: spark.map((x) => x.avgLatencyMs),
      },
    }
  }

  private liveMetrics(p: ProviderRuntime) {
    const n = p.window.length
    if (!n) return { successRate: 0, avgLatency: 0, p95Latency: 0 }
    const lats = p.window.map((x) => x.latency).sort((a, b) => a - b)
    return {
      successRate: p.window.filter((x) => x.ok).length / n,
      avgLatency: lats.reduce((a, b) => a + b, 0) / n,
      p95Latency: percentile(lats, 0.95),
    }
  }

  listProviders(): Provider[] {
    return clone(PROVIDER_IDS.map((id) => this.toProvider(id)))
  }

  getProvider(id: ProviderId): Provider {
    return clone(this.toProvider(id))
  }

  providerMetrics(id: ProviderId, minutes: number): ProviderMetrics {
    const p = this.s.providers[id]
    return clone({
      providerId: id,
      series: providerSeries(this.s, id, minutes, 10).map((x) => ({ ...x, t: iso(x.t) })),
      transitions: [...p.transitions].reverse(),
      recentErrors: [...p.errors].reverse().slice(0, 25),
    })
  }

  listAnomalies(q: AnomalyQuery): Anomaly[] {
    return clone(
      this.s.anomalies
        .filter((a) => (!q.state || a.state === q.state) && (!q.provider || a.provider === q.provider) && (!q.severity || a.severity === q.severity) && (!q.metric || a.metric === q.metric))
        .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt)),
    )
  }

  listIncidents(q: IncidentQuery): Incident[] {
    const search = q.search?.trim().toLowerCase()
    return clone(
      this.s.incidents
        .filter((i) => {
          if (q.state === 'ACTIVE' && i.state === 'RESOLVED') return false
          if (q.state === 'RESOLVED' && i.state !== 'RESOLVED') return false
          if (q.severity && i.severity !== q.severity) return false
          if (q.type && i.type !== q.type) return false
          if (q.provider && i.provider !== q.provider) return false
          if (search && !`${i.id} ${i.provider} ${i.summary} ${i.type}`.toLowerCase().includes(search)) return false
          return true
        })
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    )
  }

  getIncident(id: string): Incident | null {
    const i = this.s.incidents.find((x) => x.id === id)
    return i ? clone(i) : null
  }

  overview(windowMinutes: number): Overview {
    const buckets = bucketsInWindow(this.s, windowMinutes)
    const stepSec = Math.max(5, Math.round((windowMinutes * 60) / 60))
    const series: OverviewPoint[] = []
    for (let i = 0; i < buckets.length; i += stepSec) {
      const chunk = buckets.slice(i, i + stepSec)
      const lats = chunk.flatMap((b) => b.txn.lats).sort((a, b) => a - b)
      const n = chunk.reduce((a, b) => a + b.txn.n, 0)
      const ok = chunk.reduce((a, b) => a + b.txn.ok, 0)
      const reqs = Object.fromEntries(PROVIDER_IDS.map((id) => [id, chunk.reduce((a, b) => a + b.per[id].req, 0)])) as Record<ProviderId, number>
      const tot = PROVIDER_IDS.reduce((a, id) => a + reqs[id], 0)
      series.push({
        t: iso(chunk[chunk.length - 1].t), requests: n, successes: ok, failures: n - ok,
        avgLatencyMs: lats.length ? lats.reduce((a, b) => a + b, 0) / lats.length : 0,
        p95LatencyMs: percentile(lats, 0.95),
        share: Object.fromEntries(PROVIDER_IDS.map((id) => [id, tot ? reqs[id] / tot : 0])) as Record<ProviderId, number>,
      })
    }
    const lats = buckets.flatMap((b) => b.txn.lats).sort((a, b) => a - b)
    const total = buckets.reduce((a, b) => a + b.txn.n, 0)
    const ok = buckets.reduce((a, b) => a + b.txn.ok, 0)
    return {
      windowMinutes, generatedAt: iso(this.s.clock), series,
      totals: {
        total, successful: ok, failed: total - ok, successRate: total ? ok / total : 0,
        volumeInr: buckets.reduce((a, b) => a + b.txn.volumeInr, 0),
        avgLatencyMs: lats.length ? lats.reduce((a, b) => a + b, 0) / lats.length : 0,
        p95LatencyMs: percentile(lats, 0.95),
        activeIncidents: this.s.incidents.filter((i) => i.state !== 'RESOLVED').length,
        activeAnomalies: this.s.anomalies.filter((a) => a.state === 'ACTIVE').length,
      },
    }
  }

  systemHealth(): SystemHealth {
    const s = this.s
    const recent = bucketsInWindow(s, 1)
    const txn = recent.reduce((a, b) => a + b.txn.n, 0)
    const txnOk = recent.reduce((a, b) => a + b.txn.ok, 0)
    const lats = recent.flatMap((b) => b.txn.lats).sort((a, b) => a - b)
    const errRate = txn ? 1 - txnOk / txn : 0
    const states = PROVIDER_IDS.map((id) => s.providers[id].state)
    const down = states.filter((x: HealthState) => x === 'DOWN').length
    const impaired = states.filter((x: HealthState) => x !== 'HEALTHY').length
    const rps = txn / Math.max(1, recent.length)
    const attempts = recent.reduce((a, b) => a + PROVIDER_IDS.reduce((x, id) => x + b.per[id].req, 0), 0)
    const attemptFails = recent.reduce((a, b) => a + PROVIDER_IDS.reduce((x, id) => x + b.per[id].fail, 0), 0)
    const jitter = (base: number, spread: number) => base + (Math.sin(s.clock / 3100 + base) + 1) * spread
    const at = iso(s.clock)
    const avail = PROVIDER_IDS.reduce((a, id) => a + this.toProvider(id).availability, 0) / PROVIDER_IDS.length
    const svc = (x: Omit<ServiceHealth, 'lastCheckAt'>): ServiceHealth => ({ ...x, lastCheckAt: at })
    const services: ServiceHealth[] = [
      svc({ id: 'api', name: 'API', status: 'UP', uptimePct: 99.99, latencyMs: jitter(9, 4), requestRate: rps, errorRate: 0, dependsOn: ['orchestrator'] }),
      svc({
        id: 'orchestrator', name: 'Payment Orchestrator', status: errRate > 0.25 ? 'DEGRADED' : 'UP', uptimePct: 99.98,
        latencyMs: lats.length ? lats.reduce((a, b) => a + b, 0) / lats.length : 0, requestRate: rps, errorRate: errRate,
        dependsOn: ['routing', 'providers', 'postgres', 'kafka'], note: errRate > 0.25 ? 'Elevated end-to-end failure rate' : undefined,
      }),
      svc({
        id: 'routing', name: 'Routing Engine', status: down === PROVIDER_IDS.length ? 'DOWN' : 'UP', uptimePct: 99.99,
        latencyMs: jitter(2, 1.5), requestRate: rps, errorRate: 0, dependsOn: ['redis', 'ml'],
        note: down === PROVIDER_IDS.length ? 'No eligible providers' : undefined,
      }),
      svc({
        id: 'providers', name: 'Provider Layer', status: down === PROVIDER_IDS.length ? 'DOWN' : impaired ? 'DEGRADED' : 'UP',
        uptimePct: avail * 100, latencyMs: PROVIDER_IDS.reduce((a, id) => a + this.liveMetrics(s.providers[id]).avgLatency, 0) / PROVIDER_IDS.length,
        requestRate: attempts / Math.max(1, recent.length), errorRate: attempts ? attemptFails / attempts : 0, dependsOn: [],
        note: impaired ? `${impaired} of ${PROVIDER_IDS.length} providers impaired` : undefined,
      }),
      svc({ id: 'postgres', name: 'PostgreSQL', status: 'UP', uptimePct: 99.99, latencyMs: jitter(4, 2.5), requestRate: rps * 3, errorRate: 0, dependsOn: [] }),
      svc({ id: 'redis', name: 'Redis', status: 'UP', uptimePct: 99.99, latencyMs: jitter(0.8, 0.5), requestRate: rps * 6, errorRate: 0, dependsOn: [] }),
      svc({ id: 'kafka', name: 'Kafka / Event Pipeline', status: 'UP', uptimePct: 99.97, latencyMs: jitter(14, 6), requestRate: rps * 2, errorRate: 0, dependsOn: [] }),
      svc({ id: 'ml', name: 'ML Service', status: 'UP', uptimePct: 99.95, latencyMs: jitter(22, 9), requestRate: 1, errorRate: 0, dependsOn: ['kafka'] }),
    ]
    return { generatedAt: at, services }
  }

  simulationState(): SimulationState {
    return { ...this.s.sim }
  }

  events(limit: number) {
    return clone(this.s.events.slice(-limit).reverse())
  }

  // -- writes --

  createPayment(req: CreatePaymentRequest): Payment {
    const bucket = this.s.buckets[this.s.buckets.length - 1]
    const rec = processPayment(this.s, req, Date.now(), bucket, 'operator')
    this.listeners.forEach((fn) => fn())
    return clone(this.toPayment(rec, Date.now(), true))
  }

  simulate(id: ProviderId, req: SimulateRequest): Provider {
    applySimulation(this.s, id, req)
    this.listeners.forEach((fn) => fn())
    return this.getProvider(id)
  }

  applyScenario(scenario: Scenario, provider: ProviderId): SimulationState {
    if (scenario === 'NORMAL') {
      for (const id of PROVIDER_IDS) applySimulation(this.s, id, { action: 'RECOVER' })
      this.s.sim.trafficMultiplier = 1
      this.s.sim.running = true
    } else {
      applySimulation(this.s, provider, { action: SCENARIO_ACTION[scenario] })
    }
    this.s.sim.activeScenario = scenario
    this.s.sim.scenarioProvider = scenario === 'NORMAL' ? null : provider
    this.listeners.forEach((fn) => fn())
    return this.simulationState()
  }

  setTraffic(req: TrafficRequest): SimulationState {
    if (req.running !== undefined) this.s.sim.running = req.running
    if (req.multiplier !== undefined) this.s.sim.trafficMultiplier = Math.min(6, Math.max(0.25, req.multiplier))
    logEvent(this.s, null, 'TRAFFIC', 'INFO', `Synthetic traffic ${this.s.sim.running ? `running at ${this.s.sim.trafficMultiplier}×` : 'paused'}`)
    this.listeners.forEach((fn) => fn())
    return this.simulationState()
  }
}

let instance: SimulationEngine | null = null
export const getEngine = (): SimulationEngine => (instance ??= new SimulationEngine())
