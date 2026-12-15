import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  FileText,
  Image as ImageIcon,
  SlidersHorizontal,
  ShoppingCart,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  FolderOpen,
  Info,
  Layers,
  Copy,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { PRINT_CONFIG } from '../../config/appConfig'
import { ROUTES } from '../../routes/routeConfig'
import { getStudentUploads } from '../../services/documentService'
import { getShopFiles } from '../../services/shopLibraryService'
import {
  addToCart,
  calculatePrintEstimate,
  getCartSummary,
  parsePageRangeCount,
} from '../../services/cartService'

const DEFAULT_PRINT_CONFIG = {
  printType: 'normal',
  paperSize: 'A4',
  sides: 'single',
  color: 'bw',
  binding: 'none',
  copies: 1,
  pagesPerSheet: 1,
  pageRangeMode: 'all',
  customPageRange: '',
  posterFinish: 'matte',
  posterOrientation: 'portrait',
  fitToPage: true,
  notes: '',
}

export default function ConfigurePrintPage() {
  const { student } = useAuth()
  const location = useLocation()

  const [availableDocs, setAvailableDocs] = useState([])
  const [selectedDoc, setSelectedDoc] = useState(location.state?.selectedDocument || null)
  const [config, setConfig] = useState(() => {
    const incoming = location.state?.selectedDocument
    if (incoming?.recommendedConfig) {
      return { ...DEFAULT_PRINT_CONFIG, ...incoming.recommendedConfig }
    }
    return DEFAULT_PRINT_CONFIG
  })

  const [cartSummary, setCartSummary] = useState({ totalItems: 0, totalAmount: 0 })
  const [addedBanner, setAddedBanner] = useState(null)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    async function loadSources() {
      const [uploads, shopFiles] = await Promise.all([
        getStudentUploads(student.studentId),
        getShopFiles(),
      ])
      const combined = [...uploads, ...shopFiles]
      setAvailableDocs(combined)
      if (!selectedDoc && combined.length > 0) {
        const first = combined[0]
        setSelectedDoc(first)
        if (first.recommendedConfig) {
          setConfig((prev) => ({ ...prev, ...first.recommendedConfig }))
        }
      }
    }
    loadSources()
    getCartSummary(student.studentId).then(setCartSummary)
  }, [student.studentId])

  const handleSelectDocument = (docId) => {
    const found = availableDocs.find((d) => d.id === docId) || null
    setSelectedDoc(found)
    setAddedBanner(null)
    setFormError('')
    if (found?.recommendedConfig) {
      setConfig({ ...DEFAULT_PRINT_CONFIG, ...found.recommendedConfig })
    } else {
      setConfig(DEFAULT_PRINT_CONFIG)
    }
  }

  const handlePrintTypeChange = (newType) => {
    setConfig((prev) => ({
      ...prev,
      printType: newType,
      paperSize: newType === 'poster' ? 'A3' : 'A4',
      sides: newType === 'poster' ? 'single' : prev.sides,
      binding: newType === 'poster' ? 'none' : prev.binding,
      pagesPerSheet: newType === 'poster' ? 1 : prev.pagesPerSheet,
      pageRangeMode: newType === 'poster' ? 'all' : prev.pageRangeMode,
    }))
  }

  const pageRangeValidation = useMemo(() => {
    if (!selectedDoc || config.printType === 'poster' || config.pageRangeMode === 'all') {
      return { valid: true, count: selectedDoc?.pageCount || 1, error: null }
    }
    return parsePageRangeCount(config.customPageRange, selectedDoc.pageCount)
  }, [selectedDoc, config.printType, config.pageRangeMode, config.customPageRange])

  const estimate = useMemo(() => {
    if (!selectedDoc) return null
    return calculatePrintEstimate(selectedDoc.pageCount, config)
  }, [selectedDoc, config])

  const handleAddToCart = async (e) => {
    e.preventDefault()
    setFormError('')
    setAddedBanner(null)

    if (!selectedDoc) {
      setFormError('Please select a document from your uploads or the shop library first.')
      return
    }
    if (!pageRangeValidation.valid) {
      setFormError(pageRangeValidation.error)
      return
    }

    try {
      const addedItem = await addToCart(student.studentId, {
        document: selectedDoc,
        printConfig: config,
      })
      const summary = await getCartSummary(student.studentId)
      setCartSummary(summary)
      setAddedBanner(addedItem)
    } catch (err) {
      setFormError(err.message || 'Could not add print job to cart.')
    }
  }

  const isPoster = config.printType === 'poster'
  const paperSizes = PRINT_CONFIG.paperSizes[isPoster ? 'poster' : 'normal']

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Configure Printing</h1>
          <p className="mt-1 text-sm text-slate-600">
            Customize paper, colour, sides, binding, and copies, then add the job to your cart.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm shadow-sm">
          <ShoppingCart size={18} className="text-navy-700" aria-hidden="true" />
          <Link to={ROUTES.cart} className="font-medium text-slate-700 hover:underline">
            Cart: <strong className="text-navy-900">{cartSummary.totalItems}</strong>{' '}
            {cartSummary.totalItems === 1 ? 'job' : 'jobs'}
          </Link>
          <span className="text-slate-300">|</span>
          <span className="font-bold text-navy-800">₹{cartSummary.totalAmount.toFixed(2)}</span>
        </div>
      </div>

      {/* Document Picker Bar */}
      <section className="card space-y-3" aria-labelledby="doc-picker-h">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="doc-picker-h" className="text-base font-semibold text-navy-900">
            1. Selected Document
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link to={ROUTES.upload} className="inline-flex items-center gap-1 font-semibold text-navy-700 underline">
              <UploadCloud size={14} aria-hidden="true" />
              Upload new file
            </Link>
            <span className="text-slate-300">•</span>
            <Link to={ROUTES.shopFiles} className="inline-flex items-center gap-1 font-semibold text-navy-700 underline">
              <FolderOpen size={14} aria-hidden="true" />
              Browse shop library
            </Link>
          </div>
        </div>

        <select
          value={selectedDoc?.id || ''}
          onChange={(e) => handleSelectDocument(e.target.value)}
          className="input"
          aria-label="Select document to print"
        >
          <option value="" disabled>
            -- Choose an uploaded file or shop library file --
          </option>
          <optgroup label="Your Uploaded Files">
            {availableDocs
              .filter((d) => d.sourceType === 'upload')
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.pageCount} {d.pageCount === 1 ? 'page' : 'pages'} • {d.sizeLabel})
                </option>
              ))}
          </optgroup>
          <optgroup label="College Xerox Shop Library">
            {availableDocs
              .filter((d) => d.sourceType === 'shop')
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.pageCount} {d.pageCount === 1 ? 'page' : 'pages'})
                </option>
              ))}
          </optgroup>
        </select>

        {selectedDoc && (
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            {selectedDoc.fileKind === 'image' ? (
              <ImageIcon size={18} className="shrink-0 text-navy-700" aria-hidden="true" />
            ) : (
              <FileText size={18} className="shrink-0 text-navy-700" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="truncate font-semibold text-navy-900">
                {selectedDoc.title || selectedDoc.name}
              </p>
              <p className="text-slate-500">
                Source: {selectedDoc.sourceType === 'upload' ? 'Your Upload' : 'Shop Library'} •{' '}
                {selectedDoc.pageCount} {selectedDoc.pageCount === 1 ? 'page' : 'pages'} •{' '}
                {selectedDoc.sizeLabel}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Main Split: Configuration Form + Live Print Summary */}
      <form onSubmit={handleAddToCart} className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Printing Type */}
          <section className="card space-y-4">
            <h2 className="text-base font-semibold text-navy-900">2. Printing Mode &amp; Paper</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {PRINT_CONFIG.printTypes.map((pt) => {
                const active = config.printType === pt.id
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => handlePrintTypeChange(pt.id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-navy-700 bg-navy-50 ring-1 ring-navy-700'
                        : 'border-slate-200 hover:border-navy-300'
                    }`}
                  >
                    <p className="font-semibold text-navy-900">{pt.label}</p>
                    <p className="mt-1 text-xs text-slate-600">{pt.description}</p>
                  </button>
                )
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="paperSize" className="mb-1 block text-sm font-medium text-slate-700">
                  Paper Size
                </label>
                <select
                  id="paperSize"
                  value={config.paperSize}
                  onChange={(e) => setConfig({ ...config, paperSize: e.target.value })}
                  className="input"
                >
                  {paperSizes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="colorMode" className="mb-1 block text-sm font-medium text-slate-700">
                  Colour Mode
                </label>
                <select
                  id="colorMode"
                  value={config.color}
                  onChange={(e) => setConfig({ ...config, color: e.target.value })}
                  className="input"
                >
                  {PRINT_CONFIG.colorOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} ({isPoster ? `₹${c.posterBaseRate}/poster` : `₹${c.ratePerSide}/side`})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Conditional Options: Normal Printing vs Poster Printing */}
            {!isPoster ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sidesMode" className="mb-1 block text-sm font-medium text-slate-700">
                    Printing Side
                  </label>
                  <select
                    id="sidesMode"
                    value={config.sides}
                    onChange={(e) => setConfig({ ...config, sides: e.target.value })}
                    className="input"
                  >
                    {PRINT_CONFIG.sidesOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bindingType" className="mb-1 block text-sm font-medium text-slate-700">
                    Binding
                  </label>
                  <select
                    id="bindingType"
                    value={config.binding}
                    onChange={(e) => setConfig({ ...config, binding: e.target.value })}
                    className="input"
                  >
                    {PRINT_CONFIG.bindingOptions.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label} {b.fee > 0 ? `(+₹${b.fee}/copy)` : '(Free)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="posterFinish" className="mb-1 block text-sm font-medium text-slate-700">
                    Poster Paper &amp; Finish
                  </label>
                  <select
                    id="posterFinish"
                    value={config.posterFinish}
                    onChange={(e) => setConfig({ ...config, posterFinish: e.target.value })}
                    className="input"
                  >
                    {PRINT_CONFIG.posterFinishOptions.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label} {f.fee > 0 ? `(+₹${f.fee})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="posterOrientation" className="mb-1 block text-sm font-medium text-slate-700">
                    Poster Orientation
                  </label>
                  <select
                    id="posterOrientation"
                    value={config.posterOrientation}
                    onChange={(e) => setConfig({ ...config, posterOrientation: e.target.value })}
                    className="input"
                  >
                    {PRINT_CONFIG.posterOrientationOptions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </section>

          {/* Copies vs Pages Per Sheet & Page Range */}
          <section className="card space-y-4">
            <h2 className="text-base font-semibold text-navy-900">
              3. Copies, Layout &amp; Page Range
            </h2>

            {/* Explicit visual explanation separating Copies vs Pages per Sheet */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-3.5">
                <label htmlFor="copiesInput" className="flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                  <Copy size={16} className="text-navy-600" aria-hidden="true" />
                  Number of Copies
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  How many complete sets of this document you want printed.
                </p>
                <input
                  id="copiesInput"
                  type="number"
                  min={1}
                  max={200}
                  value={config.copies}
                  onChange={(e) =>
                    setConfig({ ...config, copies: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="input mt-2"
                />
              </div>

              <div className={`rounded-xl border border-slate-200 p-3.5 ${isPoster ? 'opacity-60' : ''}`}>
                <label htmlFor="pagesPerSheet" className="flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                  <Layers size={16} className="text-navy-600" aria-hidden="true" />
                  Pages per Sheet (N-up Layout)
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  How many document slides/pages shrink onto <strong>one side</strong> of paper.
                </p>
                <select
                  id="pagesPerSheet"
                  disabled={isPoster}
                  value={config.pagesPerSheet}
                  onChange={(e) => setConfig({ ...config, pagesPerSheet: Number(e.target.value) })}
                  className="input mt-2"
                >
                  {PRINT_CONFIG.pagesPerSheetOptions.map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'page per sheet (Normal 100%)' : `pages per sheet (${n}-in-1 grid)`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!isPoster && (
              <div className="space-y-2 pt-1">
                <span className="block text-sm font-medium text-slate-700">Page Range</span>
                <div className="flex flex-wrap gap-3">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="radio"
                      name="pageRangeMode"
                      checked={config.pageRangeMode === 'all'}
                      onChange={() => setConfig({ ...config, pageRangeMode: 'all' })}
                    />
                    All pages ({selectedDoc?.pageCount || 1})
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="radio"
                      name="pageRangeMode"
                      checked={config.pageRangeMode === 'custom'}
                      onChange={() => setConfig({ ...config, pageRangeMode: 'custom' })}
                    />
                    Selected pages only
                  </label>
                </div>

                {config.pageRangeMode === 'custom' && (
                  <div className="pt-1">
                    <input
                      type="text"
                      value={config.customPageRange}
                      onChange={(e) => setConfig({ ...config, customPageRange: e.target.value })}
                      placeholder={`e.g. 1-5, 8 (max ${selectedDoc?.pageCount || 1})`}
                      className="input"
                      aria-label="Custom page range"
                    />
                    {!pageRangeValidation.valid && (
                      <p className="mt-1 text-xs text-red-600">{pageRangeValidation.error}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div>
              <label htmlFor="printNotes" className="mb-1 block text-sm font-medium text-slate-700">
                Special Instructions for Operator (Optional)
              </label>
              <input
                id="printNotes"
                type="text"
                maxLength={140}
                value={config.notes}
                onChange={(e) => setConfig({ ...config, notes: e.target.value })}
                placeholder="e.g., Leave margin on left for punching, or print cover page on thick sheet"
                className="input"
              />
            </div>
          </section>
        </div>

        {/* Right Column: Live Print Preview & Summary */}
        <aside className="space-y-4">
          <div className="card sticky top-4 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <SlidersHorizontal size={18} className="text-navy-700" aria-hidden="true" />
              <h2 className="text-lg font-bold text-navy-900">Print Summary</h2>
            </div>

            {!selectedDoc || !estimate ? (
              <p className="text-sm text-slate-500">
                Select a document on the left to preview sheet count and estimated cost.
              </p>
            ) : (
              <>
                <div className="rounded-lg bg-navy-50 p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-navy-600">
                    Document
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-navy-900">
                    {selectedDoc.title || selectedDoc.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {estimate.selectedPages} of {selectedDoc.pageCount} pages selected
                  </p>
                </div>

                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Mode &amp; Size</dt>
                    <dd className="font-medium text-navy-900">
                      {isPoster ? 'Poster' : 'Normal'} • {config.paperSize}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Colour &amp; Side</dt>
                    <dd className="font-medium text-navy-900">
                      {config.color === 'color' ? 'Colour' : 'B&W'} •{' '}
                      {isPoster ? 'Single' : config.sides === 'double' ? 'Double-sided' : 'Single-sided'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Copies × Layout</dt>
                    <dd className="font-medium text-navy-900">
                      {config.copies} {config.copies === 1 ? 'copy' : 'copies'} ({config.pagesPerSheet}/sheet)
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Binding / Finish</dt>
                    <dd className="font-medium text-navy-900">
                      {isPoster
                        ? PRINT_CONFIG.posterFinishOptions.find((f) => f.id === config.posterFinish)?.label.split(' (')[0]
                        : PRINT_CONFIG.bindingOptions.find((b) => b.id === config.binding)?.label.split(' (')[0]}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2">
                    <dt className="text-slate-500">Physical Paper Sheets</dt>
                    <dd className="font-semibold text-navy-900">
                      {estimate.totalPhysicalSheets} {estimate.totalPhysicalSheets === 1 ? 'sheet' : 'sheets'}
                    </dd>
                  </div>
                </dl>

                {/* Price Breakdown */}
                <div className="space-y-1.5 border-t border-slate-200 pt-3 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Printing charges</span>
                    <span>₹{estimate.printingCost.toFixed(2)}</span>
                  </div>
                  {estimate.bindingCost > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Binding fee</span>
                      <span>₹{estimate.bindingCost.toFixed(2)}</span>
                    </div>
                  )}
                  {estimate.finishCost > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Poster finish</span>
                      <span>₹{estimate.finishCost.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-navy-900">
                    <span>Estimated Total</span>
                    <span>₹{estimate.estimatedTotal.toFixed(2)}</span>
                  </div>
                </div>

                {formError && (
                  <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                {addedBanner && (
                  <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                      <CheckCircle2 size={16} aria-hidden="true" />
                      Added to Shared Cart!
                    </div>
                    <p>
                      Saved <strong>{addedBanner.document.title}</strong> ({addedBanner.printConfig.copies}{' '}
                      {addedBanner.printConfig.copies === 1 ? 'copy' : 'copies'}, ₹
                      {addedBanner.estimate.estimatedTotal.toFixed(2)}) to your cart.
                    </p>
                    <Link to={ROUTES.cart} className="inline-block font-semibold text-emerald-900 underline">
                      View cart &amp; checkout
                    </Link>
                  </div>
                )}

                <button type="submit" className="btn btn-primary w-full py-2.5">
                  <ShoppingCart size={18} aria-hidden="true" />
                  Add to Cart
                </button>

                <p className="flex items-start gap-1.5 text-[11px] text-slate-500">
                  <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Review, edit and check out your jobs from the cart. Payment is demonstration only.
                </p>
              </>
            )}
          </div>
        </aside>
      </form>
    </div>
  )
}