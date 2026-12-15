import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, ListOrdered, Ticket } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ROUTES, orderConfirmationPath } from '../../routes/routeConfig'
import { ORDER_STATUSES } from '../../config/appConfig'
import {
  ACTIVE_STATUSES, STATUS_FLOW, canCancelOrder, cancelOrder,
  getPaymentMethodMeta, getQueuePosition, getStatusMeta, getStudentOrders,
} from '../../services/orderService'
import { formatCurrency } from '../../services/pricingService'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge'
import OrderSummary, { fmtDateTime } from '../../components/OrderSummary'
import DemoNotice from '../../components/DemoNotice'
import EmptyState from '../../components/EmptyState'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
]

function ProgressSteps({ status }) {
  if (status === 'cancelled') return <p className="text-xs font-medium text-red-700">{getStatusMeta('cancelled').description}</p>
  const current = STATUS_FLOW.indexOf(status)
  return (
    <ol className="flex flex-wrap gap-1.5" aria-label="Order progress">
      {STATUS_FLOW.map((s, i) => (
        <li key={s} aria-current={i === current ? 'step' : undefined}
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${i < current ? 'bg-navy-100 text-navy-700' : i === current ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-400'}`}>
          {ORDER_STATUSES.find((x) => x.id === s).label}
        </li>
      ))}
    </ol>
  )
}

export default function OrdersPage() {
  const { student } = useAuth()
  const [orders, setOrders] = useState([])
  const [positions, setPositions] = useState({})
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [openId, setOpenId] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [message, setMessage] = useState('')

  const refresh = useCallback(async () => {
    const list = await getStudentOrders(student.studentId)
    const pos = {}
    for (const o of list) pos[o.id] = await getQueuePosition(o.id)
    setOrders(list)
    setPositions(pos)
    setLoading(false)
  }, [student.studentId])

  useEffect(() => {
    refresh()
    const onStorage = (event) => { if (!event.key || event.key === 'cx_demo_orders') refresh() }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [refresh])

  const visible = orders.filter((o) => {
    if (filter === 'active') return ACTIVE_STATUSES.includes(o.status)
    if (filter === 'completed') return o.status === 'completed'
    if (filter === 'cancelled') return o.status === 'cancelled'
    return true
  })

  const doCancel = async () => {
    const result = await cancelOrder(cancelTarget.id)
    setMessage(result.ok ? `Order ${cancelTarget.id} was cancelled.` : result.error)
    setCancelTarget(null)
    await refresh()
  }


  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">My Orders &amp; Queue</h1>
          <p className="mt-1 text-sm text-slate-600">Your order history, queue tokens and current status.</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter orders">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
              className={`rounded-full border px-3 py-1 text-sm font-medium ${filter === f.id ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>{f.label}</button>
          ))}
        </div>
      </div>

      <DemoNotice>Demonstration data stored in this browser. Order updates are managed from the shop admin demo dashboard. Refresh this page to see the latest status; real-time backend notifications are not connected.</DemoNotice>

      {message && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}

      {loading ? (
        <p className="text-sm text-slate-500">Loading orders…</p>
      ) : orders.length === 0 ? (
        <div className="card">
          <EmptyState icon={ListOrdered} title="No orders yet">Orders you place will appear here with their queue token and status.</EmptyState>
          <div className="flex justify-center gap-3 pb-4"><Link to={ROUTES.cart} className="btn-primary">Go to cart</Link></div>
        </div>
      ) : visible.length === 0 ? (
        <div className="card"><EmptyState icon={ListOrdered} title="No orders in this view">Try another filter.</EmptyState></div>
      ) : (
        <ul className="space-y-4" aria-label="Orders">
          {visible.map((order) => {
            const open = openId === order.id
            const method = getPaymentMethodMeta(order.payment.method)
            return (
              <li key={order.id} className="card space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-navy-900">{order.id}</p>
                    <p className="text-xs text-slate-500">{fmtDateTime(order.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-lg bg-navy-50 px-3 py-1.5 text-navy-900">
                    <Ticket size={16} aria-hidden="true" />
                    <span className="text-xs text-navy-600">Token</span>
                    <span className="text-lg font-extrabold tracking-widest">{order.token}</span>
                  </div>
                </div>

                <dl className="grid gap-3 text-sm sm:grid-cols-4">
                  <div><dt className="text-slate-500">Total</dt><dd className="font-bold text-navy-900">{formatCurrency(order.pricing.total)}</dd></div>
                  <div><dt className="text-slate-500">Payment method</dt><dd className="font-medium text-navy-900">{method.short}</dd></div>
                  <div><dt className="text-slate-500">Payment status</dt><dd className="mt-0.5"><PaymentStatusBadge status={order.payment.status} /></dd></div>
                  <div><dt className="text-slate-500">Order status</dt><dd className="mt-0.5"><OrderStatusBadge status={order.status} /></dd></div>
                </dl>

                <ProgressSteps status={order.status} />
                {positions[order.id] && (
                  <p className="text-xs text-slate-500">Demo queue position: <strong className="text-navy-900">#{positions[order.id]}</strong> among active orders</p>
                )}
                <p className="text-xs text-slate-500">{getStatusMeta(order.status).description}</p>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <button type="button" className="btn-secondary" aria-expanded={open} onClick={() => setOpenId(open ? null : order.id)}>
                    {open ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}{open ? 'Hide details' : 'View details'}
                  </button>
                  <Link to={orderConfirmationPath(order.id)} className="btn-secondary">Open token page</Link>
                  {canCancelOrder(order) && <button type="button" className="btn-secondary text-red-700 hover:bg-red-50" onClick={() => setCancelTarget(order)}>Cancel order</button>}

                </div>

                {open && <div className="border-t border-slate-100 pt-4"><OrderSummary order={order} /></div>}
              </li>
            )
          })}
        </ul>
      )}

      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="cx-h">
          <div className="absolute inset-0 bg-navy-900/60" onClick={() => setCancelTarget(null)} />
          <div className="card relative z-10 w-full max-w-sm space-y-4">
            <h2 id="cx-h" className="text-lg font-bold text-navy-900">Cancel order {cancelTarget.id}?</h2>
            <p className="text-sm text-slate-600">Your queue token {cancelTarget.token} will no longer be valid. {cancelTarget.payment.method === 'online_demo' ? 'This was a demo payment, so nothing needs refunding.' : 'You have not paid yet.'}</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setCancelTarget(null)}>Keep order</button>
              <button type="button" className="btn bg-red-600 text-white hover:bg-red-700" onClick={doCancel}>Cancel order</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
