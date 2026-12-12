import { isSimulation } from '@/lib/config'
import type { RoutingDecisionSummary, RoutingSnapshot, RoutingWeights } from '@/types'
import { api } from './api'
import { viaSimulation } from './simulation-gateway'

export const getRoutingSnapshot = (): Promise<RoutingSnapshot> =>
  isSimulation ? viaSimulation((e) => e.routingSnapshot()) : api.get('/api/routing/scores')

export const listRoutingDecisions = (limit: number): Promise<RoutingDecisionSummary[]> =>
  isSimulation ? viaSimulation((e) => e.listDecisions(limit)) : api.get('/api/routing/decisions', { limit })

export const updateRoutingWeights = (weights: RoutingWeights): Promise<RoutingWeights> =>
  isSimulation ? viaSimulation((e) => e.setWeights(weights)) : api.put('/api/routing/weights', weights)
