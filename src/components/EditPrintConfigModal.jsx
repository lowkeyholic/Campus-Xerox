import { useEffect, useMemo, useRef, useState } from 'react'
import { X, AlertCircle } from 'lucide-react'
import { PRINT_CONFIG, ORDER_PRICING } from '../config/appConfig'
import { calculatePrintEstimate, formatCurrency, parsePageRangeCount } from '../services/pricingService'

// Edit the printing configuration of a cart item. Prices come from the central pricing service.
export default function EditPrintConfigModal({ item, onSave, onClose }) {
  const [config, setConfig] = useState({ ...item.printConfig })
  const [error, setError] = useState('')
  const firstFieldRef = useRef(null)
  const isPoster = config.printType === 'poster'
  const paperSizes = PRINT_CONFIG.paperSizes[isPoster ? 'poster' : 'normal']
  const pageCount = item.document.pageCount

  useEffect(() => {
    firstFieldRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const set = (patch) => { setConfig((prev) => ({ ...prev, ...patch })); setError('') }

  const handlePrintType = (type) => set({
    printType: type,
    paperSize: type === 'poster' ? 'A3' : 'A4',
    sides: type === 'poster' ? 'single' : config.sides,
    binding: type === 'poster' ? 'none' : config.binding,
    pagesPerSheet: type === 'poster' ? 1 : config.pagesPerSheet,
    pageRangeMode: type === 'poster' ? 'all' : config.pageRangeMode,
  })

  const rangeCheck = useMemo(() => {
    if (isPoster || config.pageRangeMode === 'all') return { valid: true }
    return parsePageRangeCount(config.customPageRange, pageCount)
  }, [isPoster, config.pageRangeMode, config.customPageRange, pageCount])

  const estimate = useMemo(() => calculatePrintEstimate(pageCount, config), [pageCount, config])

  const handleSave = (e) => {
    e.preventDefault()
    if (!rangeCheck.valid) { setError(rangeCheck.error); return }
    const copies = Math.max(1, Math.min(ORDER_PRICING.maxCopiesPerItem, Number(config.copies) || 1))
    onSave({ ...config, copies })
  }

  const label = 'mb-1 block text-sm font-medium text-slate-700'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="edit-config-h">
      <div className="absolute inset-0 bg-navy-900/60" onClick={onClose} />
      <form onSubmit={handleSave} className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4">
          <div className="min-w-0">
            <h2 id="edit-config-h" className="text-lg font-bold text-navy-900">Edit printing settings</h2>
            <p className="truncate text-sm text-slate-500">{item.document.title} • {pageCount} {pageCount === 1 ? 'page' : 'pages'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {PRINT_CONFIG.printTypes.map((pt) => (
              <button key={pt.id} type="button" onClick={() => handlePrintType(pt.id)}
                className={`rounded-xl border p-3 text-left text-sm transition ${config.printType === pt.id ? 'border-navy-700 bg-navy-50 ring-1 ring-navy-700' : 'border-slate-200 hover:border-navy-300'}`}>
                <span className="font-semibold text-navy-900">{pt.label}</span>
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ec-paper" className={label}>Paper size</label>
              <select id="ec-paper" ref={firstFieldRef} className="input" value={config.paperSize} onChange={(e) => set({ paperSize: e.target.value })}>
                {paperSizes.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ec-color" className={label}>Colour mode</label>
              <select id="ec-color" className="input" value={config.color} onChange={(e) => set({ color: e.target.value })}>
                {PRINT_CONFIG.colorOptions.map((c) => <option key={c.id} value={c.id}>{c.label} ({isPoster ? `${formatCurrency(c.posterBaseRate)}/poster` : `${formatCurrency(c.ratePerSide)}/side`})</option>)}
              </select>
            </div>

            {!isPoster ? (
              <>
                <div>
                  <label htmlFor="ec-sides" className={label}>Printing side</label>
                  <select id="ec-sides" className="input" value={config.sides} onChange={(e) => set({ sides: e.target.value })}>
                    {PRINT_CONFIG.sidesOptions.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ec-binding" className={label}>Binding</label>
                  <select id="ec-binding" className="input" value={config.binding} onChange={(e) => set({ binding: e.target.value })}>
                    {PRINT_CONFIG.bindingOptions.map((b) => <option key={b.id} value={b.id}>{b.label} {b.fee > 0 ? `(+${formatCurrency(b.fee)}/copy)` : '(Free)'}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ec-pps" className={label}>Pages per sheet</label>
                  <select id="ec-pps" className="input" value={config.pagesPerSheet} onChange={(e) => set({ pagesPerSheet: Number(e.target.value) })}>
                    {PRINT_CONFIG.pagesPerSheetOptions.map((n) => <option key={n} value={n}>{n} per sheet</option>)}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="ec-finish" className={label}>Poster paper &amp; finish</label>
                  <select id="ec-finish" className="input" value={config.posterFinish} onChange={(e) => set({ posterFinish: e.target.value })}>
                    {PRINT_CONFIG.posterFinishOptions.map((f) => <option key={f.id} value={f.id}>{f.label} {f.fee > 0 ? `(+${formatCurrency(f.fee)})` : ''}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ec-orient" className={label}>Orientation</label>
                  <select id="ec-orient" className="input" value={config.posterOrientation} onChange={(e) => set({ posterOrientation: e.target.value })}>
                    {PRINT_CONFIG.posterOrientationOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                  </select>
                </div>
              </>
            )}

            <div>
              <label htmlFor="ec-copies" className={label}>Number of copies</label>
              <input id="ec-copies" type="number" min={1} max={ORDER_PRICING.maxCopiesPerItem} className="input" value={config.copies}
                onChange={(e) => set({ copies: Math.max(1, Math.min(ORDER_PRICING.maxCopiesPerItem, Number(e.target.value) || 1)) })} />
            </div>
          </div>

          {!isPoster && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-slate-700">Page range</legend>
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input type="radio" name="ec-range" checked={config.pageRangeMode === 'all'} onChange={() => set({ pageRangeMode: 'all' })} />All pages ({pageCount})
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input type="radio" name="ec-range" checked={config.pageRangeMode === 'custom'} onChange={() => set({ pageRangeMode: 'custom' })} />Selected pages only
                </label>
              </div>
              {config.pageRangeMode === 'custom' && (
                <>
                  <input type="text" className="input" aria-label="Custom page range" value={config.customPageRange} placeholder={`e.g. 1-5, 8 (max ${pageCount})`} onChange={(e) => set({ customPageRange: e.target.value })} />
                  {!rangeCheck.valid && <p className="text-xs text-red-600">{rangeCheck.error}</p>}
                </>
              )}
            </fieldset>
          )}

          <div>
            <label htmlFor="ec-notes" className={label}>Special instructions (optional)</label>
            <input id="ec-notes" type="text" maxLength={140} className="input" value={config.notes || ''} onChange={(e) => set({ notes: e.target.value })} />
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            {estimate.selectedPages} pages • {estimate.totalPhysicalSheets} sheets • New item total{' '}
            <strong className="text-navy-900">{formatCurrency(estimate.estimatedTotal)}</strong>
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save changes</button>
          </div>
        </div>
      </form>
    </div>
  )
}
