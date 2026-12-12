import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createPayment, getPayment, listPayments } from '@/services/payments'
import type { PaymentQuery } from '@/types'

export const usePayments = (q: PaymentQuery) =>
  useQuery({ queryKey: ['payments', q], queryFn: () => listPayments(q), placeholderData: keepPreviousData })

export const usePayment = (id: string | null) =>
  useQuery({ queryKey: ['payment', id], queryFn: () => getPayment(id as string), enabled: !!id })

export function useCreatePayment() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: createPayment, onSuccess: () => void qc.invalidateQueries() })
}
