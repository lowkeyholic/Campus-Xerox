import { getStatusMeta, getPaymentStatusMeta } from '../services/orderService'

const TONES = {
  slate: 'bg-slate-100 text-slate-700',
  blue: 'bg-blue-50 text-blue-800',
  amber: 'bg-amber-50 text-amber-900',
  green: 'bg-emerald-50 text-emerald-800',
  red: 'bg-red-50 text-red-700',
}

function Badge({ tone, children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone] || TONES.slate}`}>
      {children}
    </span>
  )
}

export function OrderStatusBadge({ status }) {
  const meta = getStatusMeta(status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

export function PaymentStatusBadge({ status }) {
  const meta = getPaymentStatusMeta(status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}
