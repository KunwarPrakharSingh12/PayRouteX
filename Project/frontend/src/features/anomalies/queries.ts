import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listAnomalies } from '@/services/anomalies'
import type { AnomalyQuery } from '@/types'

export const useAnomalies = (q: AnomalyQuery = {}) =>
  useQuery({ queryKey: ['anomalies', q], queryFn: () => listAnomalies(q), placeholderData: keepPreviousData })
