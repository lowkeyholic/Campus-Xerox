import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileText, Image as ImageIcon, Minus, Plus, Pencil, Trash2, ShoppingCart, ArrowRight, AlertCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ROUTES } from '../../routes/routeConfig'
import { ORDER_PRICING } from '../../config/appConfig'
import { getCartItems, removeFromCart, updateCartItem, updateCartItemCopies } from '../../services/cartService'
import { calculateOrderTotals, formatCurrency } from '../../services/pricingService'
import EmptyState from '../../components/EmptyState'
import PrintSettingsSummary from '../../components/PrintSettingsSummary'
import PriceBreakdown, { OrderTotals } from '../../components/PriceBreakdown'
import EditPrintConfigModal from '../../components/EditPrintConfigModal'

export default function CartPage() {
  const { student } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [pendingRemove, setPendingRemove] = useState(null)
  const [message, setMessage] = useState('')

  const refresh = useCallback(async () => {
    setItems(await getCartItems(student.studentId))
    setLoading(false)
  }, [student.studentId])

  useEffect(() => { refresh() }, [refresh])

  const totals = calculateOrderTotals(items)

  const changeCopies = async (item, next) => {
    const copies = Math.max(1, Math.min(ORDER_PRICING.maxCopiesPerItem, Number(next) || 1))
    if (copies === item.printConfig.copies) return
    await updateCartItemCopies(student.studentId, item.id, copies)
    await refresh()
  }

  const saveConfig = async (printConfig) => {
    try {
      await updateCartItem(student.studentId, editing.id, { printConfig })
      setEditing(null)
      setMessage('Printing settings updated.')
      await refresh()
    } catch (err) {
      setMessage(err.message || 'Could not update this item.')
    }
  }

  const confirmRemove = async () => {
    await removeFromCart(student.studentId, pendingRemove.id)
    setPendingRemove(null)
    setMessage('Item removed from cart.')
    await refresh()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Your Cart</h1>
        <p className="mt-1 text-sm text-slate-600">Review your print jobs, adjust copies or settings, then proceed to checkout.</p>
      </div>

      {message && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}

      {loading ? (
        <p className="text-sm text-slate-500">Loading cart…</p>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState icon={ShoppingCart} title="Your cart is empty">
            Upload a document or pick a shop file, configure printing and add it to your cart.
          </EmptyState>
          <div className="flex flex-wrap justify-center gap-3 pb-4">
            <Link to={ROUTES.upload} className="btn-primary">Upload documents</Link>
            <Link to={ROUTES.shopFiles} className="btn-secondary">Browse shop files</Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <ul className="space-y-4 lg:col-span-2" aria-label="Cart items">
            {items.map((item) => {
              const Icon = item.document.fileKind === 'image' ? ImageIcon : FileText
              const cfg = item.printConfig
              return (
                <li key={item.id} className="card space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-600"><Icon size={20} aria-hidden="true" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-navy-900">{item.document.title}</p>
                      <p className="text-xs text-slate-500">
                        {item.document.sourceType === 'shop' ? 'Shop library' : 'Your upload'} • {item.estimate.selectedPages} of {item.document.pageCount} pages • {item.estimate.totalPhysicalSheets} sheets in total
                      </p>
                    </div>
                    <p className="shrink-0 text-lg font-bold text-navy-900">{formatCurrency(item.estimate.estimatedTotal)}</p>
                  </div>

                  <PrintSettingsSummary printConfig={cfg} />
                  {cfg.notes && <p className="text-xs italic text-slate-500">Note: {cfg.notes}</p>}
                  <PriceBreakdown printConfig={cfg} estimate={item.estimate} />

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2" role="group" aria-label={`Copies of ${item.document.title}`}>
                      <button type="button" className="btn-secondary px-2.5 py-1.5" aria-label="Decrease copies" disabled={cfg.copies <= 1} onClick={() => changeCopies(item, cfg.copies - 1)}><Minus size={16} /></button>
                      <input type="number" min={1} max={ORDER_PRICING.maxCopiesPerItem} value={cfg.copies} aria-label="Number of copies"
                        onChange={(e) => changeCopies(item, e.target.value)} className="input w-20 text-center" />
                      <button type="button" className="btn-secondary px-2.5 py-1.5" aria-label="Increase copies" disabled={cfg.copies >= ORDER_PRICING.maxCopiesPerItem} onClick={() => changeCopies(item, cfg.copies + 1)}><Plus size={16} /></button>
                      <span className="text-xs text-slate-500">{cfg.copies === 1 ? 'copy' : 'copies'}</span>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className="btn-secondary" onClick={() => setEditing(item)}><Pencil size={16} aria-hidden="true" />Edit settings</button>
                      <button type="button" className="btn-secondary text-red-700 hover:bg-red-50" onClick={() => setPendingRemove(item)}><Trash2 size={16} aria-hidden="true" />Remove</button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <aside>
            <div className="card sticky top-4 space-y-4">
              <h2 className="text-lg font-bold text-navy-900">Order total</h2>
              <OrderTotals totals={totals} />
              {!totals.meetsMinimum && (
                <p role="alert" className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Minimum order amount is {formatCurrency(totals.minimumOrderAmount)}.
                </p>
              )}
              <button type="button" className="btn-primary w-full py-2.5" disabled={!totals.meetsMinimum} onClick={() => navigate(ROUTES.checkout)}>
                Proceed to checkout<ArrowRight size={16} aria-hidden="true" />
              </button>
              <Link to={ROUTES.configurePrint} className="btn-secondary w-full">Add another document</Link>
              <p className="text-[11px] text-slate-500">Prices are demonstration prices from the shop rate card and may change.</p>
            </div>
          </aside>
        </div>
      )}

      {editing && <EditPrintConfigModal item={editing} onSave={saveConfig} onClose={() => setEditing(null)} />}

      {pendingRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="rm-h">
          <div className="absolute inset-0 bg-navy-900/60" onClick={() => setPendingRemove(null)} />
          <div className="card relative z-10 w-full max-w-sm space-y-4">
            <h2 id="rm-h" className="text-lg font-bold text-navy-900">Remove this item?</h2>
            <p className="text-sm text-slate-600">“{pendingRemove.document.title}” will be removed from your cart.</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setPendingRemove(null)}>Keep</button>
              <button type="button" className="btn bg-red-600 text-white hover:bg-red-700" onClick={confirmRemove}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
