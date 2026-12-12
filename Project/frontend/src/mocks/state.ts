import type {
  Anomaly, AnomalyMetric, Incident, Payment, PaymentAttempt, ProviderConfig, ProviderError, ProviderId,
  RoutingDecision, RoutingWeights, SimulationEvent, SimulationState, StateTransition, HealthState, AuditEntry,
  LifecycleStep,
} from '@/types'

export interface Sample {
  t: number
  ok: boolean
  timeout: boolean
  latency: number
}

export interface BreachCounter {
  breach: number
  clear: number
}

export interface ProviderRuntime {
  id: ProviderId
  name: string
  capacityRps: number
  baseline: ProviderConfig
  config: ProviderConfig
  state: HealthState
  healthScore: number
  window: Sample[]
  consecutiveFailures: number
  lowHealthTicks: number
  highHealthTicks: number
  probeStreak: number
  recovering: boolean
  ramp: number
  allocation: number
  load: number
  lastLoggedShare: number
  lastRampMilestone: number
  transitions: StateTransition[]
  errors: ProviderError[]
  incidentId: string | null
  breaches: Record<AnomalyMetric, BreachCounter>
  /** Recent attempt timestamps, used for load and rate-limit accounting. */
  recentAttempts: number[]
}

export interface ProviderBucket {
  req: number
  ok: number
  fail: number
  timeout: number
  rateLimited: number
  lats: number[]
  down: boolean
}

export interface Bucket {
  t: number
  txn: { n: number; ok: number; lats: number[]; volumeInr: number }
  per: Record<ProviderId, ProviderBucket>
}

/** Internal payment record: the final outcome is known at creation, status is derived from the clock on read. */
export interface PaymentRecord {
  base: Omit<Payment, 'status'>
  finalStatus: Exclude<Payment['status'], 'PROCESSING'>
  attemptLog: PaymentAttempt[]
  routing: RoutingDecision
  lifecycle: LifecycleStep[]
  audit: AuditEntry[]
}

export interface EngineState {
  clock: number
  providers: Record<ProviderId, ProviderRuntime>
  weights: RoutingWeights
  buckets: Bucket[]
  payments: PaymentRecord[]
  paymentIndex: Map<string, PaymentRecord>
  anomalies: Anomaly[]
  incidents: Incident[]
  events: SimulationEvent[]
  sim: SimulationState
  counters: { incident: number; anomaly: number; event: number }
  /** Backfill suppresses wall-clock-dependent behaviour. */
  backfilling: boolean
}
