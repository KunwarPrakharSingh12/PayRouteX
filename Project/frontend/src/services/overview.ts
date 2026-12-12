import { isSimulation } from '@/lib/config'
import type { Overview } from '@/types'
import { api } from './api'
import { viaSimulation } from './simulation-gateway'

export const getOverview = (windowMinutes: number): Promise<Overview> =>
  isSimulation ? viaSimulation((e) => e.overview(windowMinutes)) : api.get('/api/overview', { windowMinutes })
