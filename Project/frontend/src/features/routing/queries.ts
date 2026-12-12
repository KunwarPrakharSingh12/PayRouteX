import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRoutingSnapshot, listRoutingDecisions, updateRoutingWeights } from '@/services/routing'

export const useRoutingSnapshot = () => useQuery({ queryKey: ['routing-snapshot'], queryFn: getRoutingSnapshot })

export const useRoutingDecisions = (limit: number) =>
  useQuery({ queryKey: ['routing-decisions', limit], queryFn: () => listRoutingDecisions(limit) })

export function useUpdateWeights() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: updateRoutingWeights, onSuccess: () => void qc.invalidateQueries() })
}
