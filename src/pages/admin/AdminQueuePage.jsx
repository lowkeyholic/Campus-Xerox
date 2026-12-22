
import { useCallback, useEffect, useState } from 'react'
import {
  Search,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Download,
  Printer,
  LoaderCircle,
} from 'lucide-react'

import {
  getAllOrders,
  updateOrderStatus,
  updateOrderPaymentStatus,
} from '../../services/orderService'

import { getAdminUploadedFile } from '../../services/adminDocumentService'
import { ORDER_STATUSES } from '../../config/appConfig'
import { formatCurrency } from '../../services/pricingService'
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/StatusBadge'
import OrderSummary, { fmtDateTime } from '../../components/OrderSummary'
import DemoNotice from '../../components/DemoNotice'

function getExtension(fileName = '') {
  return fileName.split('.').pop()?.toLowerCase() || ''
}

function downloadFile(file) {
  const link = document.createElement('a')
  link.href = file.signedUrl
  link.download = file.name
  link.target = '_blank'
  link.rel = 'noopener noreferrer'

  document.body.appendChild(link)
  link.click()
  link.remove()
}

function openPrintWindow(printWindow, blob, fileName) {
  const objectUrl = URL.createObjectURL(blob)
  const safeTitle = fileName.replace(/[<>&"']/g, '')

  printWindow.document.open()
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Print - ${safeTitle}</title>
        <style>
          html, body {
            margin: 0;
            padding: 0;
            width: 100%;
            height: 100%;
          }
          iframe {
            width: 100%;
            height: 100%;
            border: 0;
          }
        </style>
      </head>
      <body>
        <iframe id="printFrame" title="Document to print"></iframe>
        <script>
          const frame = document.getElementById('printFrame');
          frame.onload = () => {
            setTimeout(() => {
              window.focus();
              window.print();
            }, 700);
          };
          frame.src = ${JSON.stringify(objectUrl)};
        </script>
      </body>
    </html>
  `)

  printWindow.document.close()

  printWindow.onafterprint = () => {
    URL.revokeObjectURL(objectUrl)
  }
}

export default function AdminQueuePage() {
  const [orders, setOrders] = useState([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('active')
  const [paymentMethod, setPaymentMethod] = useState('all')
  const [paymentStatus, setPaymentStatus] = useState('all')
  const [open, setOpen] = useState('')
  const [message, setMessage] = useState('')
  const [busyFile, setBusyFile] = useState('')

  const refresh = useCallback(async () => {
    try {
      setOrders(await getAllOrders())
    } catch (error) {
      setMessage(error.message || 'Could not load orders.')
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const update = async (id, next) => {
    const result = await updateOrderStatus(
      id,
      next,
      'Updated by shop admin'
    )

    setMessage(
      result.ok
        ? `${id} updated to ${next}.`
        : result.error
    )

    await refresh()
  }

  const markPaid = async (id) => {
    const result = await updateOrderPaymentStatus(
      id,
      'paid',
      'Marked paid at shop by admin'
    )

    setMessage(
      result.ok
        ? `${id} payment marked paid.`
        : result.error
    )

    await refresh()
  }

  const handleDownload = async (item) => {
    const uploadId = item.document?.id

    if (!uploadId) {
      setMessage('This item does not contain an uploaded-file ID.')
      return
    }

    setBusyFile(`${uploadId}-download`)
    setMessage('')

    try {
      const file = await getAdminUploadedFile(uploadId)
      downloadFile(file)
      setMessage(`Download requested: ${file.name}`)
    } catch (error) {
      setMessage(error.message || 'Could not download the file.')
    } finally {
      setBusyFile('')
    }
  }

  const handlePrint = async (item) => {
    const uploadId = item.document?.id

    if (!uploadId) {
      setMessage('This item does not contain an uploaded-file ID.')
      return
    }

    // Open the popup immediately to avoid browser popup blocking.
    const printWindow = window.open('', '_blank')

    if (!printWindow) {
      setMessage('Allow pop-ups for Campus Xerox and try again.')
      return
    }

    setBusyFile(`${uploadId}-print`)
    setMessage('')

    try {
      const file = await getAdminUploadedFile(uploadId)
      const extension = getExtension(file.name)

      // Word files are downloaded in their original format.
      if (extension === 'doc' || extension === 'docx') {
        printWindow.close()
        downloadFile(file)

        setMessage(
          `Downloaded ${file.name}. Open it in Word or LibreOffice and select Print.`
        )
        return
      }

      if (!['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(extension)) {
        throw new Error('Printing is not supported for this file format.')
      }

      const response = await fetch(file.signedUrl)

      if (!response.ok) {
        throw new Error('Could not retrieve the file for printing.')
      }

      const blob = await response.blob()

      openPrintWindow(printWindow, blob, file.name)

      setMessage(`Print window opened for ${file.name}.`)
    } catch (error) {
      printWindow.close()
      setMessage(error.message || 'Could not open the print window.')
    } finally {
      setBusyFile('')
    }
  }

  const visible = orders.filter((order) => {
    const search = query.trim().toLowerCase()

    const matchText =
      !search ||
      [
        order.token,
        order.id,
        order.student?.fullName,
        order.studentId,
        order.student?.usn,
      ].some((value) =>
        String(value || '').toLowerCase().includes(search)
      )

    const matchStatus =
      status === 'all' ||
      (
        status === 'active'
          ? ['placed', 'accepted', 'printing', 'ready'].includes(order.status)
          : order.status === status
      )

    return (
      matchText &&
      matchStatus &&
      (paymentMethod === 'all' ||
        order.payment.method === paymentMethod) &&
      (paymentStatus === 'all' ||
        order.payment.status === paymentStatus)
    )
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            Order queue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage student orders and payment records.
          </p>
        </div>

        <button className="btn-secondary" onClick={refresh}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <DemoNotice>
        Payment labels are mock records only. Online demo payments cannot
        be verified here; COD can be recorded as paid at the counter
        without claiming a gateway connection.
      </DemoNotice>

      {message && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {message}
        </p>
      )}

      <section className="card grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="sm:col-span-2">
          <span className="mb-1 block text-xs font-semibold text-slate-500">
            Search token, order or student
          </span>

          <div className="relative">
            <Search
              className="absolute left-3 top-3 text-slate-400"
              size={17}
            />

            <input
              className="input pl-9"
              placeholder="CX-ABCD or ORD-..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </label>

        <label>
          <span className="mb-1 block text-xs font-semibold text-slate-500">
            Order status
          </span>

          <select
            className="input"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="active">Active queue</option>
            <option value="all">All orders</option>
            {ORDER_STATUSES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="mb-1 block text-xs font-semibold text-slate-500">
            Payment method
          </span>

          <select
            className="input"
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value)}
          >
            <option value="all">All methods</option>
            <option value="cod">COD / Pay at shop</option>
            <option value="online_demo">Online demo</option>
          </select>
        </label>

        <label>
          <span className="mb-1 block text-xs font-semibold text-slate-500">
            Payment status
          </span>

          <select
            className="input"
            value={paymentStatus}
            onChange={(event) => setPaymentStatus(event.target.value)}
          >
            <option value="all">All payment states</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid at shop</option>
            <option value="demo_paid">Demo paid</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
      </section>

      <p className="text-sm text-slate-500">
        Showing {visible.length} of {orders.length} orders
      </p>

      {visible.length === 0 ? (
        <div className="card py-12 text-center text-sm text-slate-500">
          No orders match these filters.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((order) => (
            <article
              key={order.id}
              className="card space-y-4"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="font-bold text-navy-900">
                    {order.id}
                  </h2>

                  <p className="text-xs text-slate-500">
                    {fmtDateTime(order.createdAt)} · Queue token{' '}
                    <strong className="tracking-wider text-navy-800">
                      {order.token}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <OrderStatusBadge status={order.status} />
                  <PaymentStatusBadge status={order.payment.status} />
                </div>
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">Student</p>
                  <p className="font-semibold">
                    {order.student?.fullName || 'Student'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.studentId} · {order.student?.usn || '—'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Documents</p>
                  <p className="font-semibold">
                    {order.items?.length || 0} item(s)
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.items
                      ?.map((item) => item.document?.name)
                      .join(', ')}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Payment method</p>
                  <p className="font-semibold">
                    {order.payment.method === 'cod'
                      ? 'COD / Pay at shop'
                      : 'Online payment (Demo)'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.payment.isDemo
                      ? 'Demonstration record'
                      : 'Payable at counter'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Order total</p>
                  <p className="text-lg font-bold text-navy-900">
                    {formatCurrency(order.pricing.total)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <label className="flex items-center gap-2 text-sm">
                  <span className="font-semibold">Update status</span>

                  <select
                    className="input min-w-44"
                    value={order.status}
                    disabled={['completed', 'cancelled'].includes(order.status)}
                    onChange={(event) =>
                      update(order.id, event.target.value)
                    }
                  >
                    {ORDER_STATUSES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>

                {order.payment.method === 'cod' &&
                  order.payment.status === 'pending' &&
                  order.status !== 'cancelled' && (
                    <button
                      className="btn-secondary"
                      onClick={() => markPaid(order.id)}
                    >
                      Mark paid at shop
                    </button>
                  )}

                <button
                  className="btn-secondary ml-auto"
                  onClick={() =>
                    setOpen(open === order.id ? '' : order.id)
                  }
                >
                  {open === order.id ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}

                  {open === order.id ? 'Hide' : 'View'} details
                </button>
              </div>

              {open === order.id && (
                <div className="border-t border-slate-100 pt-4">
                  <OrderSummary order={order} />

                  <div className="mt-3">
                    <h3 className="mb-2 text-sm font-bold">
                      Uploaded documents and printing
                    </h3>

                    <div className="space-y-3">
                      {order.items?.map((item, index) => {
                        const isUpload =
                          item.document?.sourceType === 'upload'

                        const uploadId = item.document?.id

                        const isDownloading =
                          busyFile === `${uploadId}-download`

                        const isPrinting =
                          busyFile === `${uploadId}-print`

                        return (
                          <div
                            key={item.id || `${order.id}-${index}`}
                            className="rounded-lg bg-slate-50 p-3 text-sm"
                          >
                            <p className="font-semibold text-navy-900">
                              {item.document?.title ||
                                item.document?.name ||
                                'Document'}
                            </p>

                            <p className="mt-1 text-xs text-slate-600">
                              {item.printConfig?.printType} ·{' '}
                              {item.printConfig?.color} ·{' '}
                              {item.printConfig?.paperSize} ·{' '}
                              {item.printConfig?.sides} sided ·{' '}
                              {item.printConfig?.copies} copies · Binding:{' '}
                              {item.printConfig?.binding || 'none'}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              Payment: {order.payment.method} /{' '}
                              {order.payment.status}
                            </p>

                            {isUpload && uploadId ? (
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  className="btn-secondary"
                                  disabled={Boolean(busyFile)}
                                  onClick={() => handleDownload(item)}
                                >
                                  {isDownloading ? (
                                    <LoaderCircle
                                      size={15}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <Download size={15} />
                                  )}

                                  {isDownloading
                                    ? 'Downloading...'
                                    : 'Download original'}
                                </button>

                                <button
                                  type="button"
                                  className="btn-secondary"
                                  disabled={Boolean(busyFile)}
                                  onClick={() => handlePrint(item)}
                                >
                                  {isPrinting ? (
                                    <LoaderCircle
                                      size={15}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <Printer size={15} />
                                  )}

                                  {isPrinting
                                    ? 'Preparing print...'
                                    : 'Print'}
                                </button>
                              </div>
                            ) : (
                              <p className="mt-2 text-xs text-slate-500">
                                This item is not a student-uploaded file.
                              </p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
