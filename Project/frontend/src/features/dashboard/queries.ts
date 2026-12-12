import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getOverview } from '@/services/overview'

export const useOverview = (windowMinutes: number) =>
  useQuery({ queryKey: ['overview', windowMinutes], queryFn: () => getOverview(windowMinutes), placeholderData: keepPreviousData })
