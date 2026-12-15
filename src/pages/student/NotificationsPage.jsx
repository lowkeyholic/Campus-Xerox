import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getNotifications } from '../../services/orderService'
import { orderConfirmationPath } from '../../routes/routeConfig'
import { fmtDateTime } from '../../components/OrderSummary'
import EmptyState from '../../components/EmptyState'
import DemoNotice from '../../components/DemoNotice'

export default function NotificationsPage() {
  const { student } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const refresh = () => getNotifications(student.studentId).then((list) => { setItems(list); setLoading(false) })
    refresh()
    const onStorage = (event) => { if (!event.key || event.key === 'cx_demo_orders') refresh() }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [student.studentId])

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Notifications</h1>
      <DemoNotice>These are order updates recorded in this browser. Push, SMS or live real-time notifications are not connected yet.</DemoNotice>
      <div className="card">
        {loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : items.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications yet">Updates about your orders and queue token will appear here once you place an order.</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((n) => (
              <li key={n.id}>
                <Link to={orderConfirmationPath(n.orderId)} className="block py-3 hover:bg-slate-50">
                  <p className="text-sm font-semibold text-navy-900">{n.title}</p>
                  <p className="text-sm text-slate-600">{n.message}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{fmtDateTime(n.at)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
