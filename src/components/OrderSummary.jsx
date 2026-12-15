import { FileText, Image as ImageIcon } from 'lucide-react'
import PrintSettingsSummary from './PrintSettingsSummary'
import PriceBreakdown, { OrderTotals } from './PriceBreakdown'
import { OrderStatusBadge, PaymentStatusBadge } from './StatusBadge'
import { getPaymentMethodMeta, getStatusMeta } from '../services/orderService'

const fmtDateTime = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
export { fmtDateTime }

// Read-only view of a stored order (items, settings, price, payment, status history).
export default function OrderSummary({ order }) {
  const method = getPaymentMethodMeta(order.payment.method)
  return (
    <div className="space-y-5">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-slate-500">Order ID</dt><dd className="font-semibold text-navy-900">{order.id}</dd></div>
        <div><dt className="text-slate-500">Queue token</dt><dd className="font-semibold text-navy-900">{order.token}</dd></div>
        <div><dt className="text-slate-500">Placed on</dt><dd className="font-medium text-navy-900">{fmtDateTime(order.createdAt)}</dd></div>
        <div><dt className="text-slate-500">Order status</dt><dd className="mt-0.5"><OrderStatusBadge status={order.status} /></dd></div>
        <div><dt className="text-slate-500">Payment method</dt><dd className="font-medium text-navy-900">{method.short}</dd></div>
        <div><dt className="text-slate-500">Payment status</dt><dd className="mt-0.5"><PaymentStatusBadge status={order.payment.status} /></dd></div>
        {order.payment.reference && (
          <div><dt className="text-slate-500">Demo payment reference</dt><dd className="font-medium text-navy-900">{order.payment.reference}</dd></div>
        )}
      </dl>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-navy-900">Documents ({order.items.length})</h3>
        <ul className="space-y-3">
          {order.items.map((item) => {
            const Icon = item.document.fileKind === 'image' ? ImageIcon : FileText
            return (
              <li key={item.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-start gap-3">
                  <Icon size={18} className="mt-0.5 shrink-0 text-navy-700" aria-hidden="true" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <p className="truncate text-sm font-semibold text-navy-900">{item.document.title}</p>
                      <p className="text-xs text-slate-500">
                        {item.estimate.selectedPages} of {item.document.pageCount} pages • {item.printConfig.copies} {item.printConfig.copies === 1 ? 'copy' : 'copies'} • {item.estimate.totalPhysicalSheets} sheets
                      </p>
                    </div>
                    <PrintSettingsSummary printConfig={item.printConfig} />
                    {item.printConfig.notes && <p className="text-xs italic text-slate-500">Note: {item.printConfig.notes}</p>}
                    <PriceBreakdown printConfig={item.printConfig} estimate={item.estimate} />
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <OrderTotals totals={order.pricing} />

      <div>
        <h3 className="mb-2 text-sm font-semibold text-navy-900">Status history</h3>
        <ol className="space-y-1 text-xs text-slate-600">
          {order.statusHistory.map((h) => (
            <li key={`${h.status}_${h.at}`} className="flex justify-between gap-3">
              <span>{getStatusMeta(h.status).label}{h.note ? ` — ${h.note}` : ''}</span>
              <span className="shrink-0 text-slate-500">{fmtDateTime(h.at)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
