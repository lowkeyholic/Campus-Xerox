import { describe, it, expect, beforeEach } from 'vitest'
import {
  calculatePrintEstimate, calculateOrderTotals, getItemPriceLines, formatCurrency,
} from '../services/pricingService'
import {
  addToCart, clearCart, getCartItems, getCartSummary, removeFromCart, updateCartItem, updateCartItemCopies,
} from '../services/cartService'
import {
  ORDERS_KEY, ORDER_COUNTER_KEY, advanceOrderStatusDemo, cancelOrder, createOrderFromCart, generateQueueToken,
  getAllOrders, getNotifications, getOrderById, getQueuePosition, getRecentOrders, getStudentOrders, updateOrderStatus,
} from '../services/orderService'
import { storage } from '../services/storage'
import { getShopFiles } from '../services/shopLibraryService'

const student = {
  studentId: 'CX-2026-0077', fullName: 'Test Student', phone: '9876543210', usn: '1AB22CS077',
  department: 'Computer Science & Engineering', semester: 4,
}
const other = { ...student, studentId: 'CX-2026-0078', fullName: 'Other Student', phone: '9876543211', usn: '1AB22CS078' }

const baseConfig = {
  printType: 'normal', paperSize: 'A4', sides: 'single', color: 'bw', binding: 'none', copies: 1,
  pagesPerSheet: 1, pageRangeMode: 'all', customPageRange: '', posterFinish: 'matte',
  posterOrientation: 'portrait', fitToPage: true, notes: '',
}
const doc = { id: 'upl_test', sourceType: 'upload', name: 'a.pdf', title: 'a.pdf', fileKind: 'pdf', pageCount: 10, sizeLabel: '1 MB' }

beforeEach(async () => {
  storage.remove(ORDERS_KEY)
  storage.remove(ORDER_COUNTER_KEY)
  await clearCart(student.studentId)
  await clearCart(other.studentId)
})

describe('Part C: central pricing service', () => {
  it('prices B&W vs colour', () => {
    expect(calculatePrintEstimate(10, baseConfig).estimatedTotal).toBe(15) // 10 * 1.5
    expect(calculatePrintEstimate(10, { ...baseConfig, color: 'color' }).estimatedTotal).toBe(80) // 10 * 8
  })
  it('halves sheets (not price per side) for double-sided and applies pages per sheet', () => {
    const e = calculatePrintEstimate(10, { ...baseConfig, sides: 'double', pagesPerSheet: 2 })
    expect(e.sidesPerCopy).toBe(5)
    expect(e.physicalSheetsPerCopy).toBe(3)
    expect(e.estimatedTotal).toBe(7.5)
  })
  it('multiplies by copies and adds binding per copy', () => {
    const e = calculatePrintEstimate(10, { ...baseConfig, copies: 3, binding: 'spiral' })
    expect(e.printingCost).toBe(45)
    expect(e.bindingCost).toBe(75)
    expect(e.estimatedTotal).toBe(120)
  })
  it('uses the custom page range', () => {
    const e = calculatePrintEstimate(10, { ...baseConfig, pageRangeMode: 'custom', customPageRange: '1-4' })
    expect(e.selectedPages).toBe(4)
    expect(e.estimatedTotal).toBe(6)
  })
  it('prices posters by size, colour, finish and copies, ignoring binding/sides', () => {
    const e = calculatePrintEstimate(1, { ...baseConfig, printType: 'poster', paperSize: 'A2', color: 'color', posterFinish: 'laminated', copies: 2, binding: 'hard', sides: 'double' })
    expect(e.printingCost).toBe(90 * 1.8 * 2) // 324
    expect(e.finishCost).toBe(45 * 2)
    expect(e.bindingCost).toBe(0)
    expect(e.estimatedTotal).toBe(414)
  })
  it('totals an order and exposes readable price lines', () => {
    const items = [
      { printConfig: { ...baseConfig, copies: 2 }, estimate: calculatePrintEstimate(10, { ...baseConfig, copies: 2 }) },
      { printConfig: baseConfig, estimate: calculatePrintEstimate(4, baseConfig) },
    ]
    const totals = calculateOrderTotals(items)
    expect(totals.subtotal).toBe(36)
    expect(totals.total).toBe(36 + totals.serviceFee)
    expect(totals.totalCopies).toBe(3)
    expect(getItemPriceLines(items[0].printConfig, items[0].estimate).length).toBeGreaterThan(0)
    expect(formatCurrency(36)).toBe('₹36.00')
    expect(calculateOrderTotals([]).total).toBe(0)
  })
})

describe('Part C: cart updates', () => {
  it('changes copies, edits config, re-prices and removes items; keeps document data', async () => {
    const item = await addToCart(student.studentId, { document: doc, printConfig: baseConfig })
    expect(item.estimate.estimatedTotal).toBe(15)

    const more = await updateCartItemCopies(student.studentId, item.id, 4)
    expect(more.printConfig.copies).toBe(4)
    expect(more.estimate.estimatedTotal).toBe(60)

    const edited = await updateCartItem(student.studentId, item.id, { printConfig: { color: 'color', binding: 'soft' } })
    expect(edited.printConfig.copies).toBe(4)
    expect(edited.estimate.estimatedTotal).toBe(10 * 4 * 8 + 35 * 4)
    expect(edited.document.title).toBe('a.pdf')

    const [stored] = await getCartItems(student.studentId)
    expect(stored.estimate.estimatedTotal).toBe(edited.estimate.estimatedTotal)

    expect((await getCartSummary(student.studentId)).totalAmount).toBe(edited.estimate.estimatedTotal)
    await removeFromCart(student.studentId, item.id)
    expect((await getCartSummary(student.studentId)).totalItems).toBe(0)
  })
  it('rejects updating a missing item and clamps copies', async () => {
    await expect(updateCartItem(student.studentId, 'nope', {})).rejects.toThrow()
    const item = await addToCart(student.studentId, { document: doc, printConfig: baseConfig })
    expect((await updateCartItemCopies(student.studentId, item.id, 0)).printConfig.copies).toBe(1)
    expect((await updateCartItemCopies(student.studentId, item.id, 9999)).printConfig.copies).toBe(200)
  })
})

describe('Part C: orders, tokens and tracking', () => {
  it('creates a COD order from the cart, clears the cart and keeps shared data shape', async () => {
    const [shop] = await getShopFiles()
    await addToCart(student.studentId, { document: shop, printConfig: { ...baseConfig, copies: 2 } })
    await addToCart(student.studentId, { document: doc, printConfig: { ...baseConfig, color: 'color' } })

    const result = await createOrderFromCart(student, { paymentMethod: 'cod' })
    expect(result.ok).toBe(true)
    const { order } = result
    expect(order.id).toMatch(/^ORD-\d{8}-0001$/)
    expect(order.token).toMatch(/^CX-[A-Z2-9]{4}$/)
    expect(order.studentId).toBe(student.studentId)
    expect(order.student.fullName).toBe('Test Student')
    expect(order.items).toHaveLength(2)
    expect(order.items[0].printConfig).toBeTruthy()
    expect(order.items[0].document.sourceType).toBeTruthy()
    expect(order.status).toBe('placed')
    expect(order.payment).toMatchObject({ method: 'cod', status: 'pending', isDemo: false, reference: null })
    expect(order.pricing.total).toBe(order.items.reduce((s, i) => s + i.estimate.estimatedTotal, 0) + order.pricing.serviceFee)
    expect((await getCartSummary(student.studentId)).totalItems).toBe(0)
    expect(await getOrderById(order.id)).toMatchObject({ id: order.id })
  })

  it('marks demo online payments as demo_paid and honours a failed demo payment', async () => {
    await addToCart(student.studentId, { document: doc, printConfig: baseConfig })
    const failed = await createOrderFromCart(student, { paymentMethod: 'online_demo', demoPaymentSucceeded: false })
    expect(failed.ok).toBe(false)
    expect((await getCartSummary(student.studentId)).totalItems).toBe(1) // cart kept
    expect(await getAllOrders()).toHaveLength(0)

    const ok = await createOrderFromCart(student, { paymentMethod: 'online_demo' })
    expect(ok.ok).toBe(true)
    expect(ok.order.payment.status).toBe('demo_paid')
    expect(ok.order.payment.isDemo).toBe(true)
    expect(ok.order.payment.reference).toMatch(/^DEMO-/)
  })

  it('refuses empty carts, unknown payment methods and anonymous users', async () => {
    expect((await createOrderFromCart(student, { paymentMethod: 'cod' })).ok).toBe(false)
    await addToCart(student.studentId, { document: doc, printConfig: baseConfig })
    expect((await createOrderFromCart(student, { paymentMethod: 'bitcoin' })).ok).toBe(false)
    expect((await createOrderFromCart(null, { paymentMethod: 'cod' })).ok).toBe(false)
  })

  it('generates unique order IDs and tokens and scopes history per student', async () => {
    const tokens = new Set()
    const ids = new Set()
    for (let i = 0; i < 5; i += 1) {
      await addToCart(student.studentId, { document: doc, printConfig: baseConfig })
      const { order } = await createOrderFromCart(student, { paymentMethod: 'cod' })
      tokens.add(order.token); ids.add(order.id)
    }
    await addToCart(other.studentId, { document: doc, printConfig: baseConfig })
    await createOrderFromCart(other, { paymentMethod: 'cod' })
    expect(tokens.size).toBe(5)
    expect(ids.size).toBe(5)
    expect(await getStudentOrders(student.studentId)).toHaveLength(5)
    expect(await getStudentOrders(other.studentId)).toHaveLength(1)
    expect(await getAllOrders()).toHaveLength(6) // admin view sees everything
    expect(await getRecentOrders(student.studentId, 3)).toHaveLength(3)
    expect(generateQueueToken(['CX-AAAA'], () => 0)).not.toBe('CX-AAAA')
  })

  it('moves orders through statuses, supports cancel rules and builds notifications', async () => {
    await addToCart(student.studentId, { document: doc, printConfig: baseConfig })
    const { order } = await createOrderFromCart(student, { paymentMethod: 'cod' })
    expect(await getQueuePosition(order.id)).toBe(1)

    for (const expected of ['accepted', 'printing', 'ready', 'completed']) {
      const r = await advanceOrderStatusDemo(order.id)
      expect(r.order.status).toBe(expected)
    }
    const done = await getOrderById(order.id)
    expect(done.payment.status).toBe('paid') // COD paid at collection
    expect(done.statusHistory).toHaveLength(5)
    expect((await advanceOrderStatusDemo(order.id)).ok).toBe(false)
    expect((await cancelOrder(order.id)).ok).toBe(false)
    expect(await getQueuePosition(order.id)).toBeNull()
    expect((await getNotifications(student.studentId)).length).toBe(5)

    await addToCart(student.studentId, { document: doc, printConfig: baseConfig })
    const second = (await createOrderFromCart(student, { paymentMethod: 'cod' })).order
    expect((await cancelOrder(second.id)).ok).toBe(true)
    expect((await getOrderById(second.id)).status).toBe('cancelled')
    expect((await getOrderById(second.id)).payment.status).toBe('cancelled')

    await addToCart(student.studentId, { document: doc, printConfig: baseConfig })
    const third = (await createOrderFromCart(student, { paymentMethod: 'cod' })).order
    await updateOrderStatus(third.id, 'printing')
    expect((await cancelOrder(third.id)).ok).toBe(false) // too late to cancel
    expect((await updateOrderStatus(third.id, 'nonsense')).ok).toBe(false)
  })
})
