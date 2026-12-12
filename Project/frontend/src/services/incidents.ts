import { isSimulation } from '@/lib/config'
import type { Incident, IncidentQuery } from '@/types'
import { api } from './api'
import { viaSimulation } from './simulation-gateway'

export const listIncidents = (q: IncidentQuery): Promise<Incident[]> =>
  isSimulation ? viaSimulation((e) => e.listIncidents(q)) : api.get('/api/incidents', { ...q })

export const getIncident = (id: string): Promise<Incident> =>
  isSimulation ? viaSimulation((e) => e.getIncident(id), `Incident ${id} not found`) : api.get(`/api/incidents/${encodeURIComponent(id)}`)
