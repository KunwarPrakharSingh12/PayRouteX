import type { HealthState, ProviderId } from '@/types'

export const PROVIDER_COLOR: Record<ProviderId, string> = {
  'PROV-A': 'var(--prov-a)',
  'PROV-B': 'var(--prov-b)',
  'PROV-C': 'var(--prov-c)',
}

export const HEALTH_COLOR: Record<HealthState, string> = {
  HEALTHY: 'var(--ok)',
  DEGRADED: 'var(--warn)',
  DOWN: 'var(--err)',
}
