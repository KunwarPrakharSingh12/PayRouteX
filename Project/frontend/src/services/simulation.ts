import { isSimulation } from '@/lib/config'
import type { Scenario, SimulationEvent, SimulationState, TrafficRequest, ProviderId } from '@/types'
import { api } from './api'
import { viaSimulation } from './simulation-gateway'

export const getSimulationState = (): Promise<SimulationState> =>
  isSimulation ? viaSimulation((e) => e.simulationState()) : api.get('/api/simulation/state')

export const listSimulationEvents = (limit: number): Promise<SimulationEvent[]> =>
  isSimulation ? viaSimulation((e) => e.events(limit)) : api.get('/api/simulation/events', { limit })

export const applyScenario = (scenario: Scenario, provider: ProviderId): Promise<SimulationState> =>
  isSimulation
    ? viaSimulation((e) => e.applyScenario(scenario, provider))
    : api.post('/api/simulation/scenario', { scenario, provider })

export const setTraffic = (req: TrafficRequest): Promise<SimulationState> =>
  isSimulation ? viaSimulation((e) => e.setTraffic(req)) : api.post('/api/simulation/traffic', req)
