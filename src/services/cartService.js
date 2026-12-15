// Shared Cart & Print Calculation Service (Integration contract between Part B and Part C).
// Part B writes configured print jobs via addToCart().
// Part C reads/modifies items via getCartItems(), updateCartItem(), removeFromCart(), and clearCart()
// when building CartPage, Checkout/Payments, and Order creation.
//
// EXPECTED CART ITEM DATA STRUCTURE (CartItem):
// {
//   id: string,                  // e.g. 'cart_1731860000_ab12c'
//   studentId: string,           // e.g. 'CX-2026-0001'
//   document: {
//     id: string,                // uploadId or shopFileId
//     sourceType: 'upload' | 'shop',
//     name: string,              // original filename
//     title: string,             // display title
//     fileKind: 'pdf' | 'image',
//     pageCount: number,         // total pages in source document
//     sizeLabel: string,
//   },
//   printConfig: {
//     printType: 'normal' | 'poster',
//     paperSize: 'A4' | 'Letter' | 'A3' | 'A2' | 'A1',
//     sides: 'single' | 'double',
//     color: 'bw' | 'color',
//     binding: 'none' | 'spiral' | 'soft' | 'hard',
//     copies: number,            // >= 1
//     pagesPerSheet: 1 | 2 | 4,  // how many document pages are shrunk onto 1 page side
//     pageRangeMode: 'all' | 'custom',
//     customPageRange: string,   // e.g. '1-10, 15'
//     posterFinish: 'matte' | 'glossy' | 'laminated',
//     posterOrientation: 'portrait' | 'landscape',
//     fitToPage: boolean,
//     notes: string,
//   },
//   estimate: {
//     selectedPages: number,     // pages selected after applying page range
//     sidesPerCopy: number,      // ceil(selectedPages / pagesPerSheet)
//     physicalSheetsPerCopy: number, // single-sided: sidesPerCopy; double-sided: ceil(sidesPerCopy / 2)
//     totalPhysicalSheets: number,   // physicalSheetsPerCopy * copies
//     printingCost: number,
//     bindingCost: number,
//     finishCost: number,
//     estimatedTotal: number,
//   },
//   addedAt: string,             // ISO timestamp
// }

import { storage } from './storage'
import { ORDER_PRICING } from '../config/appConfig'
import { calculatePrintEstimate, parsePageRangeCount, calculateOrderTotals } from './pricingService'

const CART_KEY_PREFIX = 'cx_demo_cart_'

function getCartKey(studentId) {
  return `${CART_KEY_PREFIX}${studentId || 'guest'}`
}

// Price maths now lives in the central pricing service (src/services/pricingService.js).
// These re-exports keep the original Part B import paths working.
export { parsePageRangeCount, calculatePrintEstimate }

// Items are re-priced on every read so cart totals always follow the central pricing service.
export async function getCartItems(studentId) {
  return storage.get(getCartKey(studentId), []).map(repriceItem)
}

function repriceItem(item) {
  return { ...item, estimate: calculatePrintEstimate(item.document?.pageCount, item.printConfig || {}) }
}

// Part C: update the print configuration (e.g. copies) of an existing cart item.
export async function updateCartItem(studentId, cartItemId, changes = {}) {
  const current = storage.get(getCartKey(studentId), [])
  let updatedItem = null
  const updated = current.map((item) => {
    if (item.id !== cartItemId) return item
    const printConfig = { ...item.printConfig, ...(changes.printConfig || {}) }
    printConfig.copies = Math.max(1, Math.min(ORDER_PRICING.maxCopiesPerItem, Number(printConfig.copies) || 1))
    updatedItem = repriceItem({ ...item, printConfig })
    return updatedItem
  })
  if (!updatedItem) throw new Error('Cart item not found.')
  storage.set(getCartKey(studentId), updated)
  return updatedItem
}

export async function updateCartItemCopies(studentId, cartItemId, copies) {
  return updateCartItem(studentId, cartItemId, { printConfig: { copies } })
}

export async function addToCart(studentId, { document, printConfig }) {
  if (!studentId) throw new Error('Student session is required to add items to cart.')
  if (!document) throw new Error('Select a document before adding to cart.')

  const estimate = calculatePrintEstimate(document.pageCount, printConfig)
  const newItem = {
    id: `cart_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    studentId,
    document: {
      id: document.id,
      sourceType: document.sourceType || 'upload',
      name: document.name,
      title: document.title || document.name,
      fileKind: document.fileKind || 'pdf',
      pageCount: document.pageCount || 1,
      sizeLabel: document.sizeLabel || '',
    },
    printConfig: { ...printConfig },
    estimate,
    addedAt: new Date().toISOString(),
  }

  const current = storage.get(getCartKey(studentId), [])
  const updated = [newItem, ...current]
  storage.set(getCartKey(studentId), updated)
  return newItem
}

export async function removeFromCart(studentId, cartItemId) {
  const current = storage.get(getCartKey(studentId), [])
  const updated = current.filter((item) => item.id !== cartItemId)
  storage.set(getCartKey(studentId), updated)
  return updated
}

export async function clearCart(studentId) {
  storage.set(getCartKey(studentId), [])
  return []
}

export async function getCartSummary(studentId) {
  const items = await getCartItems(studentId)
  const totals = calculateOrderTotals(items)
  return {
    items,
    totalItems: totals.itemCount,
    totalCopies: totals.totalCopies,
    totalAmount: totals.subtotal, // items only; checkout adds any service fee via calculateOrderTotals()
    totals,
  }
}