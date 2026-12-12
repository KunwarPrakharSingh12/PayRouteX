import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listIncidents } from '@/services/incidents'
import type { IncidentQuery } from '@/types'

export const useIncidents = (q: IncidentQuery = {}) =>
  useQuery({ queryKey: ['incidents', q], queryFn: () => listIncidents(q), placeholderData: keepPreviousData })
