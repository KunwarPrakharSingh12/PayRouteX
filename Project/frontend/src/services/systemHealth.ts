import { isSimulation } from '@/lib/config'
import type { SystemHealth } from '@/types'
import { api } from './api'
import { viaSimulation } from './simulation-gateway'

export const getSystemHealth = (): Promise<SystemHealth> =>
  isSimulation ? viaSimulation((e) => e.systemHealth()) : api.get('/api/system/health')
