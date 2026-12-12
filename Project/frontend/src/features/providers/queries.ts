import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getProviderMetrics, listProviders, simulateProvider } from '@/services/providers'
import type { ProviderId, SimulateRequest } from '@/types'

export const useProviders = () => useQuery({ queryKey: ['providers'], queryFn: listProviders })

export const useProviderMetrics = (id: ProviderId, windowMinutes: number) =>
  useQuery({ queryKey: ['provider-metrics', id, windowMinutes], queryFn: () => getProviderMetrics(id, windowMinutes), placeholderData: keepPreviousData })

export function useSimulateProvider() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, req }: { id: ProviderId; req: SimulateRequest }) => simulateProvider(id, req),
    onSuccess: () => void qc.invalidateQueries(),
  })
}
