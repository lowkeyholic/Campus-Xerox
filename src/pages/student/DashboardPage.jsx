import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Bell, Receipt, ChevronRight, Ticket } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { FEATURE_NAV } from '../../config/navigation'
import { ROUTES, orderConfirmationPath } from '../../routes/routeConfig'
import { getRecentOrders, getNotifications } from '../../services/orderService'
import { formatCurrency } from '../../services/pricingService'
import { OrderStatusBadge } from '../../components/StatusBadge'
import { getCartSummary } from '../../services/cartService'
import UpcomingBadge from '../../components/UpcomingBadge'
import EmptyState from '../../components/EmptyState'
import ProfileSummary from '../../components/ProfileSummary'

export default function DashboardPage() {
  const { student } = useAuth()
  const [orders, setOrders] = useState([])
  const [notifications, setNotifications] = useState([])
  const [cartSummary, setCartSummary] = useState({ totalItems: 0, totalAmount: 0 })

  useEffect(() => {
    getRecentOrders(student.studentId).then(setOrders)
    getNotifications(student.studentId).then(setNotifications)
    getCartSummary(student.studentId).then(setCartSummary)
  }, [student.studentId])

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-xl bg-navy-800 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Welcome, {student.fullName}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-navy-100">
            <BadgeCheck size={16} aria-hidden="true" />
            Student ID: <span className="font-semibold text-white">{student.studentId}</span>
          </p>
        </div>

        {cartSummary.totalItems > 0 && (
          <Link
            to={ROUTES.cart}
            className="inline-flex items-center justify-between gap-3 rounded-lg bg-navy-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-navy-600"
          >
            <span>
              Jobs in cart: <strong>{cartSummary.totalItems}</strong> (₹
              {cartSummary.totalAmount.toFixed(2)})
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2" aria-labelledby="actions-h">
          <h2 id="actions-h" className="mb-3 text-lg font-semibold">Quick actions</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {FEATURE_NAV.map(({ key, label, path, status, description, icon: Icon }) => {
              const isActive = status === 'active'
              const inner = (
                <>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-600">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-navy-900">{label}</p>
                      {isActive ? (
                        <ChevronRight size={16} className="text-navy-600" aria-hidden="true" />
                      ) : (
                        <UpcomingBadge />
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-slate-500">{description}</p>
                  </div>
                </>
              )

              if (isActive) {
                return (
                  <Link
                    key={key}
                    to={path}
                    className="card flex gap-3 p-4 transition hover:border-navy-400 hover:shadow-md"
                  >
                    {inner}
                  </Link>
                )
              }

              return (
                <div key={key} className="card flex gap-3 p-4 opacity-90" aria-disabled="true">
                  {inner}
                </div>
              )
            })}
          </div>
        </section>
        <ProfileSummary student={student} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2" aria-labelledby="orders-h">
          <h2 id="orders-h" className="text-lg font-semibold">Recent orders</h2>
          {orders.length === 0 ? (
            <EmptyState icon={Receipt} title="No orders yet">
              Orders you place will appear here with their queue token and status.
            </EmptyState>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-slate-100">
                {orders.map((order) => (
                  <li key={order.id}>
                    <Link to={orderConfirmationPath(order.id)} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-slate-50">
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-navy-900">{order.id}</span>
                        <span className="flex items-center gap-1 text-xs text-slate-500"><Ticket size={12} aria-hidden="true" />{order.token} • {formatCurrency(order.pricing.total)}</span>
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </Link>
                  </li>
                ))}
              </ul>
              <Link to={ROUTES.queue} className="mt-2 block text-sm font-semibold text-navy-700 underline">View all orders &amp; tracking</Link>
            </>
          )}
        </section>
        <section className="card" aria-labelledby="notif-h">
          <h2 id="notif-h" className="text-lg font-semibold">Notifications</h2>
          {notifications.length === 0 ? (
            <EmptyState icon={Bell} title="Nothing new">
              Order and queue updates will show up here.
            </EmptyState>
          ) : (
            <ul className="mt-3 space-y-2">
              {notifications.slice(0, 3).map((n) => (
                <li key={n.id} className="rounded-lg bg-slate-50 p-2.5">
                  <p className="text-sm font-semibold text-navy-900">{n.title}</p>
                  <p className="text-xs text-slate-500">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
          <Link to={ROUTES.notifications} className="block text-center text-sm font-semibold text-navy-700 underline">
            Open notifications
          </Link>
        </section>
      </div>
    </div>
  )
}