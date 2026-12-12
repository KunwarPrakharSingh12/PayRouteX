import { isSimulation } from '@/lib/config'
import type { Provider, ProviderId, ProviderMetrics, SimulateRequest } from '@/types'
import { api } from './api'
import { viaSimulation } from './simulation-gateway'

export const listProviders = (): Promise<Provider[]> =>
  isSimulation ? viaSimulation((e) => e.listProviders()) : api.get('/api/providers')

export const getProvider = (id: ProviderId): Promise<Provider> =>
  isSimulation ? viaSimulation((e) => e.getProvider(id)) : api.get(`/api/providers/${id}`)

export const getProviderMetrics = (id: ProviderId, windowMinutes: number): Promise<ProviderMetrics> =>
  isSimulation
    ? viaSimulation((e) => e.providerMetrics(id, windowMinutes))
    : api.get(`/api/providers/${id}/metrics`, { windowMinutes })

export const simulateProvider = (id: ProviderId, req: SimulateRequest): Promise<Provider> =>
  isSimulation ? viaSimulation((e) => e.simulate(id, req)) : api.post(`/api/providers/${id}/simulate`, req)
