import { formatCurrency, getItemPriceLines } from '../services/pricingService'

// Per-item price lines (from the central pricing service) with an item total.
export default function PriceBreakdown({ printConfig, estimate }) {
  const lines = getItemPriceLines(printConfig, estimate)
  return (
    <dl className="space-y-1 text-xs text-slate-600">
      {lines.map((line) => (
        <div key={line.key} className="flex justify-between gap-3">
          <dt>{line.label}</dt>
          <dd className="shrink-0 font-medium text-slate-800">{formatCurrency(line.amount)}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-3 border-t border-slate-200 pt-1 text-sm font-semibold text-navy-900">
        <dt>Item total</dt>
        <dd>{formatCurrency(estimate.estimatedTotal)}</dd>
      </div>
    </dl>
  )
}

// Order-level totals block: subtotal, optional service fee, grand total.
export function OrderTotals({ totals }) {
  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between text-slate-600">
        <dt>Subtotal ({totals.itemCount} {totals.itemCount === 1 ? 'job' : 'jobs'})</dt>
        <dd>{formatCurrency(totals.subtotal)}</dd>
      </div>
      {totals.serviceFee > 0 && (
        <div className="flex justify-between text-slate-600">
          <dt>Service fee</dt>
          <dd>{formatCurrency(totals.serviceFee)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-bold text-navy-900">
        <dt>Total</dt>
        <dd>{formatCurrency(totals.total)}</dd>
      </div>
    </dl>
  )
}
