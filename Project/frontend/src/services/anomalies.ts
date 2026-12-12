import { isSimulation } from '@/lib/config'
import type { Anomaly, AnomalyQuery } from '@/types'
import { api } from './api'
import { viaSimulation } from './simulation-gateway'

export const listAnomalies = (q: AnomalyQuery): Promise<Anomaly[]> =>
  isSimulation ? viaSimulation((e) => e.listAnomalies(q)) : api.get('/api/anomalies', { ...q })
