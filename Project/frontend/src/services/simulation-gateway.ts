import { ApiError } from './api'
import type { SimulationEngine } from '@/mocks/engine'

const LATENCY_MIN_MS = 30
const LATENCY_SPREAD_MS = 90

/**
 * Single entry point from the service layer into the in-browser simulator.
 * Loaded lazily so live builds never execute simulation code.
 */
export async function viaSimulation<T>(fn: (engine: SimulationEngine) => T | null, notFound?: string): Promise<T> {
  const { getEngine } = await import('@/mocks/engine')
  await new Promise((r) => setTimeout(r, LATENCY_MIN_MS + Math.random() * LATENCY_SPREAD_MS))
  const out = fn(getEngine())
  if (out === null) throw new ApiError(notFound ?? 'Not found', 'http', 404)
  return out
}

export async function subscribeToSimulation(onTick: () => void): Promise<() => void> {
  const { getEngine } = await import('@/mocks/engine')
  return getEngine().subscribe(onTick)
}
