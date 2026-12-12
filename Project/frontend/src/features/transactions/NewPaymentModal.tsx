import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Select, TextInput } from '@/components/controls'
import { Modal } from '@/components/Overlay'
import { useToast } from '@/hooks/useToast'
import { humanize } from '@/lib/format'
import type { Currency, PaymentMethod } from '@/types'
import { useCreatePayment } from './queries'

export const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD']
export const METHODS: PaymentMethod[] = ['CARD', 'UPI', 'NET_BANKING', 'WALLET']
export const currencyOptions = CURRENCIES.map((c) => ({ value: c, label: c }))
export const methodOptions = METHODS.map((m) => ({ value: m, label: humanize(m) }))

const DEFAULTS = { merchant: 'Sandbox Merchant', amount: '1250.00', currency: 'INR' as Currency, method: 'UPI' as PaymentMethod }

export function NewPaymentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState(DEFAULTS)
  const create = useCreatePayment()
  const toast = useToast()
  const navigate = useNavigate()

  const amount = Number(form.amount)
  const valid = form.merchant.trim().length > 0 && Number.isFinite(amount) && amount > 0

  const submit = () => {
    create.mutate(
      { merchant: form.merchant.trim(), amount, currency: form.currency, method: form.method },
      {
        onSuccess: (p) => {
          toast.success(`${p.id} ${p.status.toLowerCase()}${p.provider ? ` via ${p.provider}` : ''}`)
          onClose()
          navigate(`/transactions?payment=${p.id}`)
        },
        onError: (e) => toast.error(`Payment request failed: ${e.message}`),
      },
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create simulated payment"
      subtitle="Submits a synthetic payment to the orchestrator. No real funds or credentials are involved."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!valid || create.isPending} onClick={submit}>
            {create.isPending ? 'Submitting…' : 'Submit payment'}
          </Button>
        </>
      }
    >
      <form
        className="grid grid-cols-2 gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) submit()
        }}
      >
        <TextInput label="Merchant" className="col-span-2" value={form.merchant} onChange={(e) => setForm({ ...form, merchant: e.target.value })} />
        <TextInput label="Amount" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} aria-invalid={!valid} />
        <Select label="Currency" value={form.currency} onChange={(v) => setForm({ ...form, currency: (v || 'INR') as Currency })} options={currencyOptions} />
        <Select label="Method" className="col-span-2" value={form.method} onChange={(v) => setForm({ ...form, method: (v || 'CARD') as PaymentMethod })} options={methodOptions} />
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  )
}
