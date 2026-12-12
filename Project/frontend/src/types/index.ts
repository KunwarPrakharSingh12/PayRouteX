/** Domain models shared by the live API client and the simulation engine. */

export type ProviderId = 'PROV-A' | 'PROV-B' | 'PROV-C'
export const PROVIDER_IDS: readonly ProviderId[] = ['PROV-A', 'PROV-B', 'PROV-C']

export type HealthState = 'HEALTHY' | 'DEGRADED' | 'DOWN'
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export type PaymentStatus = 'SUCCESS' | 'FAILED' | 'PROCESSING' | 'FALLBACK' | 'TIMEOUT'
export type PaymentMethod = 'CARD' | 'UPI' | 'NET_BANKING' | 'WALLET'
export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SGD'

export type AttemptStatus = 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'RATE_LIMITED'

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

// ---- Providers ---------------------------------------------------------

/** Tunable behaviour of a (simulated) provider sandbox. */
export interface ProviderConfig {
  /** Baseline success probability, percent. */
  successRate: number
  /** Mean response latency, ms. */
  latencyMs: number
  /** Additional injected failure probability, percent. */
  failureRate: number
  /** Injected timeout probability, percent. */
  timeoutRate: number
  /** Max requests per second before 429s; 0 disables the limit. */
  rateLimitRps: number
  /** Additional background load, percent of capacity. */
  loadPct: number
  outage: boolean
}

export interface StateTransition {
  from: HealthState
  to: HealthState
  at: string
  reason: string
}

export interface Provider {
  id: ProviderId
  name: string
  state: HealthState
  /** Health score 0..1 feeding the routing engine. */
  healthScore: number
  successRate: number
  avgLatencyMs: number
  p95LatencyMs: number
  /** Share of capacity currently used, 0..1. */
  load: number
  /** Share of new traffic currently allocated by the router, 0..1. */
  trafficShare: number
  /** Percentage of the window the provider was not DOWN, 0..1. */
  availability: number
  requests: number
  failures: number
  timeouts: number
  recovering: boolean
  /** Share of traffic re-admitted during recovery, 0..1. */
  recoveryProgress: number
  lastTransition: StateTransition | null
  config: ProviderConfig
  baseline: ProviderConfig
  sparkline: { successRate: number[]; latency: number[] }
}

export interface ProviderMetricPoint {
  t: string
  requests: number
  successes: number
  failures: number
  timeouts: number
  avgLatencyMs: number
  p95LatencyMs: number
  trafficShare: number
}

export interface ProviderError {
  at: string
  paymentId: string
  code: string
  latencyMs: number
}

export interface ProviderMetrics {
  providerId: ProviderId
  series: ProviderMetricPoint[]
  transitions: StateTransition[]
  recentErrors: ProviderError[]
}

export type SimulateAction =
  | 'UPDATE_CONFIG'
  | 'LATENCY_SPIKE'
  | 'HIGH_FAILURE_RATE'
  | 'TIMEOUTS'
  | 'OUTAGE'
  | 'RECOVER'

export interface SimulateRequest {
  action: SimulateAction
  config?: Partial<ProviderConfig>
}

// ---- Payments ----------------------------------------------------------

export interface PaymentAttempt {
  attempt: number
  provider: ProviderId
  status: AttemptStatus
  latencyMs: number
  errorCode: string | null
  startedAt: string
}

export interface RoutingScoreRow {
  provider: ProviderId
  eligible: boolean
  exclusionReason: string | null
  successScore: number
  latencyScore: number
  healthScore: number
  loadScore: number
  finalScore: number
  trafficShare: number
}

export interface RoutingDecision {
  id: string
  paymentId: string
  at: string
  selected: ProviderId | null
  reason: string
  weights: RoutingWeights
  scores: RoutingScoreRow[]
}

export interface LifecycleStep {
  key: string
  label: string
  at: string
  status: 'OK' | 'WARN' | 'FAIL'
  detail: string
}

export interface AuditEntry {
  at: string
  actor: string
  action: string
}

export interface Payment {
  id: string
  merchant: string
  amount: number
  currency: Currency
  method: PaymentMethod
  status: PaymentStatus
  provider: ProviderId | null
  latencyMs: number
  attempts: number
  createdAt: string
  completedAt: string | null
  /** Present on detail responses. */
  attemptLog?: PaymentAttempt[]
  routing?: RoutingDecision
  lifecycle?: LifecycleStep[]
  audit?: AuditEntry[]
}

export interface PaymentQuery {
  search?: string
  status?: PaymentStatus
  provider?: ProviderId
  method?: PaymentMethod
  currency?: Currency
  from?: string
  to?: string
  minAmount?: number
  maxAmount?: number
  sort?: PaymentSortKey
  dir?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}
export type PaymentSortKey = 'createdAt' | 'amount' | 'latencyMs' | 'attempts' | 'status' | 'merchant'

export interface CreatePaymentRequest {
  merchant: string
  amount: number
  currency: Currency
  method: PaymentMethod
}

// ---- Routing -----------------------------------------------------------

export interface RoutingWeights {
  success: number
  latency: number
  health: number
  load: number
  /** Multiplier applied to DEGRADED providers' final score. */
  degradedPenalty: number
}

export interface RoutingSnapshot {
  weights: RoutingWeights
  scores: RoutingScoreRow[]
  preferred: ProviderId | null
  evaluatedAt: string
}

export interface RoutingDecisionSummary {
  id: string
  paymentId: string
  at: string
  selected: ProviderId | null
  reason: string
  excluded: ProviderId[]
  considered: ProviderId[]
}

// ---- Anomalies & incidents --------------------------------------------

export type AnomalyMetric =
  | 'AVG_LATENCY'
  | 'P95_LATENCY'
  | 'FAILURE_RATE'
  | 'TIMEOUT_RATE'
  | 'REQUEST_VOLUME'
  | 'PROVIDER_ERRORS'
export type AnomalyState = 'ACTIVE' | 'RESOLVED'

export interface Anomaly {
  id: string
  provider: ProviderId
  metric: AnomalyMetric
  observed: number
  baseline: number
  unit: 'ms' | '%' | 'req/s'
  severity: Severity
  detectedAt: string
  resolvedAt: string | null
  state: AnomalyState
  summary: string
  systemResponse: string
  selfHealingReacted: boolean
  incidentId: string | null
}

export type IncidentType =
  | 'PROVIDER_OUTAGE'
  | 'HIGH_FAILURE_RATE'
  | 'LATENCY_SPIKE'
  | 'TIMEOUT_RATE'
  | 'DEPENDENCY_FAILURE'
  | 'OTHER'
export type IncidentState = 'OPEN' | 'MITIGATING' | 'RECOVERING' | 'RESOLVED'

export interface IncidentTimelineEntry {
  at: string
  title: string
  detail: string
  kind: 'DETECTION' | 'ACTION' | 'STATE' | 'RECOVERY' | 'RESOLUTION'
}

export interface RecoveryCheck {
  label: string
  passed: boolean
  at: string | null
}

export interface Incident {
  id: string
  provider: ProviderId
  type: IncidentType
  severity: Severity
  state: IncidentState
  startedAt: string
  resolvedAt: string | null
  summary: string
  trigger: string
  automatedResponse: string
  actionTaken: string
  trafficBefore: Partial<Record<ProviderId, number>>
  trafficNow: Partial<Record<ProviderId, number>>
  recoveryChecks: RecoveryCheck[]
  timeline: IncidentTimelineEntry[]
  resolution: string | null
}

export interface IncidentQuery {
  search?: string
  state?: 'ACTIVE' | 'RESOLVED'
  severity?: Severity
  type?: IncidentType
  provider?: ProviderId
}

export interface AnomalyQuery {
  state?: AnomalyState
  provider?: ProviderId
  severity?: Severity
  metric?: AnomalyMetric
}

// ---- Overview / system -------------------------------------------------

export interface OverviewPoint {
  t: string
  requests: number
  successes: number
  failures: number
  avgLatencyMs: number
  p95LatencyMs: number
  share: Record<ProviderId, number>
}

export interface Overview {
  windowMinutes: number
  generatedAt: string
  totals: {
    total: number
    successful: number
    failed: number
    successRate: number
    /** Volume normalised to INR. */
    volumeInr: number
    avgLatencyMs: number
    p95LatencyMs: number
    activeIncidents: number
    activeAnomalies: number
  }
  series: OverviewPoint[]
}

export type ServiceStatus = 'UP' | 'DEGRADED' | 'DOWN'

export interface ServiceHealth {
  id: string
  name: string
  status: ServiceStatus
  uptimePct: number
  latencyMs: number
  requestRate: number
  errorRate: number
  lastCheckAt: string
  dependsOn: string[]
  note?: string
}

export interface SystemHealth {
  generatedAt: string
  services: ServiceHealth[]
}

// ---- Simulation --------------------------------------------------------

export type Scenario =
  | 'NORMAL'
  | 'HIGH_FAILURE_RATE'
  | 'PROVIDER_TIMEOUT'
  | 'LATENCY_SPIKE'
  | 'PROVIDER_OUTAGE'
  | 'PROVIDER_RECOVERY'

export interface SimulationState {
  running: boolean
  trafficMultiplier: number
  activeScenario: Scenario | null
  scenarioProvider: ProviderId | null
}

export interface SimulationEvent {
  id: string
  at: string
  provider: ProviderId | null
  kind:
    | 'CONFIG'
    | 'HEALTH'
    | 'ROUTING'
    | 'ANOMALY'
    | 'INCIDENT'
    | 'RECOVERY'
    | 'TRAFFIC'
  severity: 'INFO' | 'WARN' | 'ERROR' | 'OK'
  message: string
}

export interface ScenarioRequest {
  scenario: Scenario
  provider: ProviderId
}

export interface TrafficRequest {
  running?: boolean
  multiplier?: number
}
