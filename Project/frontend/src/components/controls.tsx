import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

const FIELD =
  'h-7 w-full rounded-sm border border-line-strong bg-surface px-2 text-[12px] text-fg placeholder:text-fg-3 disabled:cursor-not-allowed disabled:opacity-50'

export function Field({ label, children, className }: { label: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId()
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <label htmlFor={id} className="eyebrow">{label}</label>
      {children(id)}
    </div>
  )
}

export function TextInput({ label, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <Field label={label} className={className}>{(id) => <input id={id} className={FIELD} {...rest} />}</Field>
}

interface SelectProps<T extends string> extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
  label: string
  value: T | ''
  onChange: (v: T | '') => void
  options: readonly { value: T; label: string }[]
  /** Label for the unfiltered option; omit to require a selection. */
  allLabel?: string
}

export function Select<T extends string>({ label, value, onChange, options, allLabel, className, ...rest }: SelectProps<T>) {
  return (
    <Field label={label} className={className}>
      {(id) => (
        <select id={id} className={FIELD} value={value} onChange={(e) => onChange(e.target.value as T | '')} {...rest}>
          {allLabel !== undefined && <option value="">{allLabel}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}
    </Field>
  )
}

interface SegmentedProps<T extends string> {
  label: string
  value: T
  onChange: (v: T) => void
  options: readonly { value: T; label: string }[]
}

export function Segmented<T extends string>({ label, value, onChange, options }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex overflow-hidden rounded-sm border border-line-strong">
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-6 px-2.5 text-[11.5px] font-medium transition-colors',
            i > 0 && 'border-l border-line-strong',
            o.value === value ? 'bg-accent-bg text-accent' : 'bg-surface text-fg-2 hover:bg-surface-2',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Tabs<T extends string>({ value, onChange, tabs, label }: { value: T; onChange: (v: T) => void; tabs: readonly { value: T; label: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-4 border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={t.value === value}
          onClick={() => onChange(t.value)}
          className={cn(
            '-mb-px border-b-2 px-0.5 pb-2 pt-1 text-[12px] font-medium transition-colors',
            t.value === value ? 'border-accent text-fg' : 'border-transparent text-fg-3 hover:text-fg',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (v: number) => void
  disabled?: boolean
  hint?: string
}

export function Slider({ label, value, min, max, step = 1, unit, onChange, disabled, hint }: SliderProps) {
  const id = useId()
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="eyebrow">{label}</label>
        <span className="text-[12px] font-semibold text-fg">{value}{unit}</span>
      </div>
      <input id={id} type="range" className="mt-1 w-full" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <div className="text-[10.5px] text-fg-3">{hint}</div>}
    </div>
  )
}

export function Switch({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2 text-[12px] text-fg disabled:opacity-50"
    >
      <span className={cn('relative h-4 w-7 rounded-full border transition-colors', checked ? 'border-err bg-err' : 'border-line-strong bg-surface-3')}>
        <span className={cn('absolute top-px h-3 w-3 rounded-full bg-white shadow-sm transition-all', checked ? 'left-[13px]' : 'left-px')} />
      </span>
      {label}
    </button>
  )
}
