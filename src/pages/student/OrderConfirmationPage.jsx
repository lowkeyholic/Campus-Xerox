import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, Ticket, ListOrdered, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ROUTES } from '../../routes/routeConfig'
import { getOrderById, getPaymentMethodMeta, getQueuePosition, getStatusMeta } from '../../services/orderService'
import { formatCurrency } from '../../services/pricingService'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge'
import OrderSummary from '../../components/OrderSummary'
import DemoNotice from '../../components/DemoNotice'
import EmptyState from '../../components/EmptyState'

export default function OrderConfirmationPage() {
  const { orderId } = useParams()
  const { student } = useAuth()
  const [order, setOrder] = useState(undefined) // undefined = loading, null = not found
  const [position, setPosition] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const found = await getOrderById(orderId)
      // Students can only open their own orders.
      const mine = found && found.studentId === student.studentId ? found : null
      if (cancelled) return
      setOrder(mine)
      if (mine) setPosition(await getQueuePosition(mine.id))
    }
    load()
    return () => { cancelled = true }
  }, [orderId, student.studentId])

  if (order === undefined) return <p className="text-sm text-slate-500">Loading order…</p>
  if (order === null) {
    return (
      <div className="card">
        <EmptyState title="Order not found">We could not find this order on your account.</EmptyState>
        <div className="flex justify-center pb-4"><Link to={ROUTES.queue} className="btn-primary">View my orders</Link></div>
      </div>
    )
  }

  const method = getPaymentMethodMeta(order.payment.method)

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-xl bg-navy-800 p-6 text-white">
        <div className="flex items-center gap-2 text-emerald-300"><CheckCircle2 size={20} aria-hidden="true" /><span className="text-sm font-semibold">Order placed successfully</span></div>
        <h1 className="mt-2 text-2xl font-bold">Thank you, {student.fullName.split(' ')[0]}!</h1>
        <p className="mt-1 text-sm text-navy-100">Keep your queue token ready. Show it at the shop counter when collecting your prints.</p>

        <div className="mt-5 flex flex-col items-start gap-4 rounded-xl bg-white p-5 text-navy-900 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-navy-600"><Ticket size={14} aria-hidden="true" />Your queue token</p>
            <p className="mt-1 text-4xl font-extrabold tracking-widest" aria-label={`Queue token ${order.token}`}>{order.token}</p>
          </div>
          <div className="text-sm">
            <p className="text-slate-500">Order ID</p>
            <p className="font-bold">{order.id}</p>
            {position && <p className="mt-1 text-xs text-slate-500">Demo queue position: <strong className="text-navy-900">#{position}</strong></p>}
          </div>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="text-base font-semibold text-navy-900">Payment &amp; status</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Amount</dt><dd className="text-lg font-bold text-navy-900">{formatCurrency(order.pricing.total)}</dd></div>
          <div><dt className="text-slate-500">Payment method</dt><dd className="font-medium text-navy-900">{method.short}</dd></div>
          <div><dt className="text-slate-500">Payment status</dt><dd className="mt-0.5"><PaymentStatusBadge status={order.payment.status} /></dd></div>
          <div><dt className="text-slate-500">Order status</dt><dd className="mt-0.5"><OrderStatusBadge status={order.status} /></dd></div>
        </dl>
        <p className="text-xs text-slate-500">{getStatusMeta(order.status).description}</p>
        {order.payment.method === 'cod' ? (
          <DemoNotice>Pay at the shop counter when you collect your order. Payment is not yet taken.</DemoNotice>
        ) : (
          <DemoNotice>This was a simulated payment (reference {order.payment.reference}). No real money was charged or transferred and no payment gateway is connected.</DemoNotice>
        )}
      </section>

      <section className="card"><h2 className="mb-4 text-base font-semibold text-navy-900">Order summary</h2><OrderSummary order={order} /></section>

      <div className="flex flex-wrap gap-3">
        <Link to={ROUTES.queue} className="btn-primary"><ListOrdered size={16} aria-hidden="true" />Track my orders</Link>
        <Link to={ROUTES.dashboard} className="btn-secondary"><LayoutDashboard size={16} aria-hidden="true" />Back to dashboard</Link>
      </div>
      <p className="text-xs text-slate-500">Order updates are demonstration data in this browser. Live notifications and a real-time backend are not connected yet.</p>
    </div>
  )
}
