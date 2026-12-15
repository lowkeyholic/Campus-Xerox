import { describe, it, expect, beforeEach } from 'vitest'
import { storage } from '../services/storage'
import { adminLogin, adminLogout, isAdminAuthenticated, ADMIN_DEMO_CREDENTIALS } from '../services/adminAuthService'
import { addShopFile, deleteShopFile, getShopFiles } from '../services/shopLibraryService'
import { updateOrderPaymentStatus, updateOrderStatus, getAllOrders, ORDERS_KEY } from '../services/orderService'
import { savePricingSettings, getPricingSettings } from '../services/adminSettingsService'
import { PRINT_CONFIG, ORDER_PRICING } from '../config/appConfig'

beforeEach(() => {
  storage.remove('cx_demo_admin_session')
  storage.remove('cx_demo_shop_files')
  storage.remove(ORDERS_KEY)
  storage.remove('cx_demo_pricing_settings')
})

describe('Part D admin demo services', () => {
  it('keeps admin demo access separate and validates the documented credentials', () => {
    expect(adminLogin('wrong', 'wrong').ok).toBe(false)
    expect(adminLogin(ADMIN_DEMO_CREDENTIALS.username, ADMIN_DEMO_CREDENTIALS.password).ok).toBe(true)
    expect(isAdminAuthenticated()).toBe(true)
    adminLogout()
    expect(isAdminAuthenticated()).toBe(false)
  })

  it('adds and deletes shop files through the same student library service', async () => {
    const added = await addShopFile({ name: 'demo.pdf', category: 'Question Papers', pageCount: 5 })
    expect((await getShopFiles()).some((f) => f.id === added.id)).toBe(true)
    expect(await deleteShopFile(added.id)).toBe(true)
    expect((await getShopFiles()).some((f) => f.id === added.id)).toBe(false)
  })

  it('persists editable rates in the centralized print configuration', () => {
    const defaults = getPricingSettings()
    const changed = structuredClone(defaults)
    changed.printConfig.colorOptions[0].ratePerSide = 2.25
    changed.orderPricing.serviceFee = 4
    savePricingSettings(changed)
    expect(PRINT_CONFIG.colorOptions[0].ratePerSide).toBe(2.25)
    expect(ORDER_PRICING.serviceFee).toBe(4)
    savePricingSettings(defaults)
  })

  it('supports COD payment recording without altering order status history', async () => {
    storage.set(ORDERS_KEY, [{ id: 'ORD-TEST', createdAt: new Date().toISOString(), status: 'ready', payment: { method: 'cod', status: 'pending', paidAt: null }, statusHistory: [] }])
    const result = await updateOrderPaymentStatus('ORD-TEST', 'paid')
    expect(result.ok).toBe(true)
    expect(result.order.payment.status).toBe('paid')
    expect(result.order.statusHistory).toHaveLength(0)
    expect(result.order.paymentHistory).toHaveLength(1)
    expect((await getAllOrders())[0].payment.status).toBe('paid')
  })

  it('rejects changing an online demo payment as if it were verified', async () => {
    storage.set(ORDERS_KEY, [{ id: 'ORD-DEMO', status: 'placed', payment: { method: 'online_demo', status: 'demo_paid' }, statusHistory: [] }])
    expect((await updateOrderPaymentStatus('ORD-DEMO', 'paid')).ok).toBe(false)
  })
})
