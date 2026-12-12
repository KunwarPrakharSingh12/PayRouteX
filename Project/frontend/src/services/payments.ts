import { isSimulation } from '@/lib/config'
import type { CreatePaymentRequest, Page, Payment, PaymentAttempt, PaymentQuery } from '@/types'
import { api } from './api'
import { viaSimulation } from './simulation-gateway'

export const listPayments = (q: PaymentQuery): Promise<Page<Payment>> =>
  isSimulation ? viaSimulation((e) => e.listPayments(q)) : api.get('/api/payments', { ...q })

export const getPayment = (id: string): Promise<Payment> =>
  isSimulation ? viaSimulation((e) => e.getPayment(id), `Payment ${id} not found`) : api.get(`/api/payments/${encodeURIComponent(id)}`)

export const getPaymentAttempts = (id: string): Promise<PaymentAttempt[]> =>
  isSimulation
    ? viaSimulation((e) => e.getPayment(id)?.attemptLog ?? null, `Payment ${id} not found`)
    : api.get(`/api/payments/${encodeURIComponent(id)}/attempts`)

export const createPayment = (req: CreatePaymentRequest): Promise<Payment> =>
  isSimulation ? viaSimulation((e) => e.createPayment(req)) : api.post('/api/payments', req)
