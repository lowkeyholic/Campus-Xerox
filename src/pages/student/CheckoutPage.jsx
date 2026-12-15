import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileText, Image as ImageIcon, ShoppingCart, ShieldAlert, Banknote, CreditCard, AlertCircle, CheckCircle2, XCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ROUTES, orderConfirmationPath } from '../../routes/routeConfig'
import { PAYMENT_METHODS } from '../../config/appConfig'
import { getCartItems } from '../../services/cartService'
import { calculateOrderTotals, formatCurrency } from '../../services/pricingService'
import { createOrderFromCart } from '../../services/orderService'
import EmptyState from '../../components/EmptyState'
import DemoNotice from '../../components/DemoNotice'
import PrintSettingsSummary from '../../components/PrintSettingsSummary'
import PriceBreakdown, { OrderTotals } from '../../components/PriceBreakdown'

const METHOD_ICONS = { cod: Banknote, online_demo: CreditCard }

export default function CheckoutPage() {
  const { student } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [method, setMethod] = useState('cod')
  const [error, setError] = useState('')
  const [showDemoPay, setShowDemoPay] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  useEffect(() => {
    getCartItems(student.studentId).then((list) => { setItems(list); setLoading(false) })
  }, [student.studentId])

  const totals = calculateOrderTotals(items)

  const placeOrder = async (demoPaymentSucceeded = true) => {
    if (submittingRef.current) return // guards against double clicks creating two orders
    submittingRef.current = true
    setSubmitting(true)
    setError('')
    try {
      const result = await createOrderFromCart(student, { paymentMethod: method, demoPaymentSucceeded })
      if (!result.ok) {
        setError(result.error)
        setShowDemoPay(false)
        return
      }
      navigate(orderConfirmationPath(result.order.id), { replace: true, state: { justPlaced: true } })
    } catch (err) {
      setError(err.message || 'Something went wrong while placing your order.')
      setShowDemoPay(false)
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const handleConfirm = () => {
    setError('')
    if (method === 'online_demo') setShowDemoPay(true)
    else placeOrder()
  }

  if (loading) return <p className="text-sm text-slate-500">Loading checkout…</p>

  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-navy-900">Checkout</h1>
        <div className="card">
          <EmptyState icon={ShoppingCart} title="Nothing to check out">Your cart is empty. Add a document to your cart first.</EmptyState>
          <div className="flex flex-wrap justify-center gap-3 pb-4">
            <Link to={ROUTES.configurePrint} className="btn-primary">Configure printing</Link>
            <Link to={ROUTES.queue} className="btn-secondary">View my orders</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-600">Check your details and documents, choose a payment option, then confirm your order.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card" aria-labelledby="co-student-h">
            <h2 id="co-student-h" className="mb-3 text-base font-semibold text-navy-900">1. Student details</h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-slate-500">Name</dt><dd className="font-medium text-navy-900">{student.fullName}</dd></div>
              <div><dt className="text-slate-500">Student ID</dt><dd className="font-medium text-navy-900">{student.studentId}</dd></div>
              <div><dt className="text-slate-500">Phone</dt><dd className="font-medium text-navy-900">{student.phone}</dd></div>
              <div><dt className="text-slate-500">USN</dt><dd className="font-medium text-navy-900">{student.usn}</dd></div>
              <div className="sm:col-span-2"><dt className="text-slate-500">Department &amp; semester</dt><dd className="font-medium text-navy-900">{student.department} • Semester {student.semester}</dd></div>
            </dl>
          </section>

          <section className="card" aria-labelledby="co-items-h">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="co-items-h" className="text-base font-semibold text-navy-900">2. Documents &amp; printing settings</h2>
              <Link to={ROUTES.cart} className="text-sm font-semibold text-navy-700 underline">Edit cart</Link>
            </div>
            <ul className="space-y-3">
              {items.map((item) => {
                const Icon = item.document.fileKind === 'image' ? ImageIcon : FileText
                return (
                  <li key={item.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
                    <div className="flex items-start gap-3">
                      <Icon size={18} className="mt-0.5 shrink-0 text-navy-700" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-navy-900">{item.document.title}</p>
                        <p className="text-xs text-slate-500">{item.estimate.selectedPages} of {item.document.pageCount} pages • {item.printConfig.copies} {item.printConfig.copies === 1 ? 'copy' : 'copies'} • {item.estimate.totalPhysicalSheets} sheets</p>
                      </div>
                      <p className="shrink-0 text-sm font-bold text-navy-900">{formatCurrency(item.estimate.estimatedTotal)}</p>
                    </div>
                    <PrintSettingsSummary printConfig={item.printConfig} />
                    {item.printConfig.notes && <p className="text-xs italic text-slate-500">Note: {item.printConfig.notes}</p>}
                    <PriceBreakdown printConfig={item.printConfig} estimate={item.estimate} />
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="card space-y-3" aria-labelledby="co-pay-h">
            <h2 id="co-pay-h" className="text-base font-semibold text-navy-900">3. Payment method</h2>
            <div role="radiogroup" aria-labelledby="co-pay-h" className="grid gap-3 sm:grid-cols-2">
              {PAYMENT_METHODS.map((m) => {
                const Icon = METHOD_ICONS[m.id] || CreditCard
                const active = method === m.id
                return (
                  <label key={m.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${active ? 'border-navy-700 bg-navy-50 ring-1 ring-navy-700' : 'border-slate-200 hover:border-navy-300'}`}>
                    <input type="radio" name="paymentMethod" value={m.id} checked={active} onChange={() => { setMethod(m.id); setError('') }} className="mt-1" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 font-semibold text-navy-900"><Icon size={18} aria-hidden="true" />{m.label}</span>
                      <span className="mt-1 block text-xs text-slate-600">{m.description}</span>
                    </span>
                  </label>
                )
              })}
            </div>
            {method === 'cod' ? (
              <DemoNotice>You will pay at the shop counter when you collect your prints. Your payment status will show “Pay at shop — not yet paid” until the shop marks it paid.</DemoNotice>
            ) : (
              <DemoNotice>Demo mode: no real payment gateway is connected. A simulated payment screen will appear, and no money is charged or transferred. The order will be marked “Demo payment”.</DemoNotice>
            )}
          </section>
        </div>

        <aside>
          <div className="card sticky top-4 space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Order summary</h2>
            <OrderTotals totals={totals} />
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{error}</span>
              </div>
            )}
            {!totals.meetsMinimum && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Minimum order amount is {formatCurrency(totals.minimumOrderAmount)}.</p>}
            <button type="button" className="btn-primary w-full py-2.5" onClick={handleConfirm} disabled={submitting || !totals.meetsMinimum}>
              {submitting ? 'Placing order…' : method === 'cod' ? 'Confirm order (pay at shop)' : 'Continue to demo payment'}
            </button>
            <p className="flex items-start gap-1.5 text-[11px] text-slate-500">
              <ShieldAlert size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              Demonstration build: orders are stored in this browser only. No real payment is processed.
            </p>
          </div>
        </aside>
      </div>

      {showDemoPay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="dp-h">
          <div className="absolute inset-0 bg-navy-900/60" onClick={() => !submitting && setShowDemoPay(false)} />
          <div className="card relative z-10 w-full max-w-md space-y-4">
            <div className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-900">Demo payment screen</div>
            <h2 id="dp-h" className="text-lg font-bold text-navy-900">Simulated online payment</h2>
            <p className="text-sm text-slate-600">Amount: <strong className="text-navy-900">{formatCurrency(totals.total)}</strong></p>
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">This is a simulation only. No payment gateway is connected, no card or UPI details are collected, and no money is charged or transferred. Choose an outcome to continue testing.</p>
            <div className="flex flex-col gap-2">
              <button type="button" className="btn-primary" disabled={submitting} onClick={() => placeOrder(true)}><CheckCircle2 size={16} aria-hidden="true" />Simulate successful payment</button>
              <button type="button" className="btn-secondary text-red-700" disabled={submitting} onClick={() => placeOrder(false)}><XCircle size={16} aria-hidden="true" />Simulate failed payment</button>
              <button type="button" className="btn-secondary" disabled={submitting} onClick={() => setShowDemoPay(false)}>Back to checkout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
