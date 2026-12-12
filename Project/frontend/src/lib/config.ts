export type DataMode = 'live' | 'simulation'

export const config = {
  dataMode: (import.meta.env.VITE_DATA_MODE === 'simulation' ? 'simulation' : 'live') as DataMode,
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, ''),
  envName: import.meta.env.VITE_ENV_NAME ?? 'local',
  /** Polling interval used as the fallback transport when the event stream is unavailable. */
  pollIntervalMs: 3000,
  /** Data older than this is flagged as stale in the UI. */
  staleAfterMs: 15000,
  requestTimeoutMs: 8000,
} as const

export const isSimulation = config.dataMode === 'simulation'
