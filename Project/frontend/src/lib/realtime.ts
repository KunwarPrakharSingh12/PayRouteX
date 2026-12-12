import type { QueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { subscribeToSimulation } from '@/services/simulation-gateway'
import { config, isSimulation } from './config'

export type Transport = 'simulation' | 'stream' | 'polling'

const STREAM_PATH = '/api/stream'
const INVALIDATE_THROTTLE_MS = 1000

let transport: Transport = isSimulation ? 'simulation' : 'polling'
const listeners = new Set<() => void>()

function setTransport(t: Transport) {
  if (t === transport) return
  transport = t
  listeners.forEach((l) => l())
}

/** Polling is the fallback transport; it is disabled while a push channel is delivering updates. */
export const pollInterval = (): number | false => (transport === 'polling' ? config.pollIntervalMs : false)

export const useTransport = (): Transport =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => transport,
  )

function throttledInvalidate(qc: QueryClient) {
  let last = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const run = () => {
    timer = undefined
    last = Date.now()
    void qc.invalidateQueries({ type: 'active' })
  }
  return () => {
    const wait = last + INVALIDATE_THROTTLE_MS - Date.now()
    if (wait <= 0) run()
    else if (!timer) timer = setTimeout(run, wait)
  }
}

/**
 * Starts the push channel for the active data mode:
 * - simulation: engine tick notifications
 * - live: Server-Sent Events from the backend, falling back to polling when unavailable
 */
export function startRealtime(qc: QueryClient): () => void {
  const invalidate = throttledInvalidate(qc)
  if (isSimulation) {
    let off: (() => void) | undefined
    let cancelled = false
    void subscribeToSimulation(invalidate).then((u) => {
      if (cancelled) u()
      else off = u
    })
    return () => {
      cancelled = true
      off?.()
    }
  }
  if (typeof EventSource === 'undefined') return () => undefined
  const es = new EventSource(`${config.apiBaseUrl}${STREAM_PATH}`)
  es.onopen = () => setTransport('stream')
  es.onmessage = invalidate
  es.onerror = () => setTransport('polling')
  return () => es.close()
}
