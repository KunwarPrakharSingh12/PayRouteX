import { useQuery } from '@tanstack/react-query'
import { getSystemHealth } from '@/services/systemHealth'

export const useSystemHealth = () => useQuery({ queryKey: ['system-health'], queryFn: getSystemHealth })
