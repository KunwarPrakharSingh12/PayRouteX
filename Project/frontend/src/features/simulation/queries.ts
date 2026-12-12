import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { applyScenario, getSimulationState, listSimulationEvents, setTraffic } from '@/services/simulation'
import type { ProviderId, Scenario } from '@/types'

export const useSimulationState = () => useQuery({ queryKey: ['simulation-state'], queryFn: getSimulationState })

export const useSimulationEvents = (limit: number) =>
  useQuery({ queryKey: ['simulation-events', limit], queryFn: () => listSimulationEvents(limit) })

export function useApplyScenario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ scenario, provider }: { scenario: Scenario; provider: ProviderId }) => applyScenario(scenario, provider),
    onSuccess: () => void qc.invalidateQueries(),
  })
}

export function useSetTraffic() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: setTraffic, onSuccess: () => void qc.invalidateQueries() })
}
