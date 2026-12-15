import { PRINT_CONFIG, ORDER_PRICING } from '../config/appConfig'
import { storage } from './storage'

const PRICING_KEY = 'cx_demo_pricing_settings'
const clone = (v) => JSON.parse(JSON.stringify(v))

export function getPricingSettings() {
  const saved = storage.get(PRICING_KEY, null)
  if (saved) applyPricingSettings(saved)
  return { printConfig: clone(PRINT_CONFIG), orderPricing: clone(ORDER_PRICING) }
}

export function applyPricingSettings(settings) {
  if (!settings?.printConfig || !settings?.orderPricing) return
  const next = settings.printConfig
  PRINT_CONFIG.colorOptions = next.colorOptions
  PRINT_CONFIG.paperSizes = next.paperSizes
  PRINT_CONFIG.bindingOptions = next.bindingOptions
  if (next.sidesOptions) PRINT_CONFIG.sidesOptions = next.sidesOptions
  PRINT_CONFIG.posterFinishOptions = next.posterFinishOptions
  ORDER_PRICING.serviceFee = Number(settings.orderPricing.serviceFee) || 0
  ORDER_PRICING.minimumOrderAmount = Number(settings.orderPricing.minimumOrderAmount) || 0
  ORDER_PRICING.maxCopiesPerItem = Math.max(1, Number(settings.orderPricing.maxCopiesPerItem) || 200)
}

export function savePricingSettings(settings) {
  const normalized = {
    printConfig: {
      colorOptions: settings.printConfig.colorOptions.map((x) => ({ ...x, ratePerSide: Number(x.ratePerSide), posterBaseRate: Number(x.posterBaseRate) })),
      paperSizes: {
        normal: settings.printConfig.paperSizes.normal.map((x) => ({ ...x, multiplier: Number(x.multiplier) })),
        poster: settings.printConfig.paperSizes.poster.map((x) => ({ ...x, multiplier: Number(x.multiplier) })),
      },
      bindingOptions: settings.printConfig.bindingOptions.map((x) => ({ ...x, fee: Number(x.fee) })),
      sidesOptions: (settings.printConfig.sidesOptions || PRINT_CONFIG.sidesOptions).map((x) => ({ ...x, rateMultiplier: Number(x.rateMultiplier) || 1 })),
      posterFinishOptions: settings.printConfig.posterFinishOptions.map((x) => ({ ...x, fee: Number(x.fee) })),
    },
    orderPricing: {
      ...settings.orderPricing,
      serviceFee: Number(settings.orderPricing.serviceFee) || 0,
      minimumOrderAmount: Number(settings.orderPricing.minimumOrderAmount) || 0,
      maxCopiesPerItem: Math.max(1, Number(settings.orderPricing.maxCopiesPerItem) || 200),
    },
  }
  applyPricingSettings(normalized)
  storage.set(PRICING_KEY, normalized)
  return getPricingSettings()
}

export function resetPricingSettings() {
  storage.remove(PRICING_KEY)
  // Restore source defaults after a page reload to avoid keeping mutated object values.
  window.location.reload()
}
