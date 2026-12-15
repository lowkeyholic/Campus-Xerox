
import { PRINT_CONFIG, ORDER_PRICING } from '../config/appConfig'

const round2 = (n) => Number(Number(n).toFixed(2))

// Format amount in Indian Rupees.
export function formatCurrency(amount) {
  const value = Number(amount) || 0

  return `${ORDER_PRICING.currencySymbol}${value.toFixed(2)}`
}

// Parse page ranges such as "1-5, 8, 11-12".
export function parsePageRangeCount(rangeStr, totalPages) {
  const maxPages = Math.max(1, Number(totalPages) || 1)

  if (!rangeStr || !rangeStr.trim()) {
    return {
      valid: false,
      count: 0,
      error: 'Enter page numbers (e.g., 1-5, 8).',
    }
  }

  const pages = new Set()
  const parts = rangeStr.split(',').map((p) => p.trim()).filter(Boolean)

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const num = Number(part)

      if (num < 1 || num > maxPages) {
        return {
          valid: false,
          count: 0,
          error: `Page ${num} is out of range (1–${maxPages}).`,
        }
      }

      pages.add(num)
    } else if (/^(\d+)\s*-\s*(\d+)$/.test(part)) {
      const [, startRaw, endRaw] = part.match(/^(\d+)\s*-\s*(\d+)$/)

      const start = Number(startRaw)
      const end = Number(endRaw)

      if (start < 1 || end > maxPages || start > end) {
        return {
          valid: false,
          count: 0,
          error: `Invalid range "${part}" (valid: 1–${maxPages}).`,
        }
      }

      for (let i = start; i <= end; i += 1) {
        pages.add(i)
      }
    } else {
      return {
        valid: false,
        count: 0,
        error: `Invalid format "${part}". Use numbers or ranges like 1-4.`,
      }
    }
  }

  return {
    valid: true,
    count: pages.size,
    error: null,
  }
}

// Calculate price and sheet estimate for one document.
export function calculatePrintEstimate(totalDocPages, config) {
  const safeTotalPages = Math.max(1, Number(totalDocPages) || 1)

  const copies = Math.max(
    1,
    Math.min(
      ORDER_PRICING.maxCopiesPerItem,
      Number(config.copies) || 1
    )
  )

  const isPoster = config.printType === 'poster'

  const pagesPerSheet = isPoster
    ? 1
    : Math.max(1, Number(config.pagesPerSheet) || 1)

  let selectedPages = safeTotalPages

  if (!isPoster && config.pageRangeMode === 'custom') {
    const parsed = parsePageRangeCount(
      config.customPageRange,
      safeTotalPages
    )

    if (!parsed.valid) {
      throw new Error(parsed.error)
    }

    selectedPages = parsed.count
  }

  if (selectedPages < 1) {
    throw new Error('Select at least one page to print.')
  }

  const sidesPerCopy = Math.ceil(selectedPages / pagesPerSheet)

  const isDouble = !isPoster && config.sides === 'double'

  const physicalSheetsPerCopy = isDouble
    ? Math.ceil(sidesPerCopy / 2)
    : sidesPerCopy

  const totalPhysicalSheets = physicalSheetsPerCopy * copies

  const colorObj =
    PRINT_CONFIG.colorOptions.find((c) => c.id === config.color) ||
    PRINT_CONFIG.colorOptions[0]

  const sizeList = PRINT_CONFIG.paperSizes[
    isPoster ? 'poster' : 'normal'
  ]

  const sizeObj =
    sizeList.find((s) => s.id === config.paperSize) ||
    sizeList[0]

  const sidesObj =
    PRINT_CONFIG.sidesOptions.find((s) => s.id === config.sides) ||
    PRINT_CONFIG.sidesOptions[0]

  let printingCost = 0
  let bindingCost = 0
  let finishCost = 0

  if (isPoster) {
    const unitPosterPrice =
      colorObj.posterBaseRate * sizeObj.multiplier

    printingCost =
      unitPosterPrice * selectedPages * copies

    const finishObj =
      PRINT_CONFIG.posterFinishOptions.find(
        (f) => f.id === config.posterFinish
      ) || PRINT_CONFIG.posterFinishOptions[0]

    finishCost =
      finishObj.fee * selectedPages * copies
  } else {
    printingCost =
      sidesPerCopy *
      copies *
      colorObj.ratePerSide *
      sizeObj.multiplier *
      (Number(sidesObj.rateMultiplier) || 1)

    const bindingObj =
      PRINT_CONFIG.bindingOptions.find(
        (b) => b.id === config.binding
      ) || PRINT_CONFIG.bindingOptions[0]

    bindingCost = bindingObj.fee * copies
  }

  const estimatedTotal = round2(
    printingCost + bindingCost + finishCost
  )

  return {
    selectedPages,
    sidesPerCopy,
    physicalSheetsPerCopy,
    totalPhysicalSheets,
    printingCost: round2(printingCost),
    bindingCost: round2(bindingCost),
    finishCost: round2(finishCost),
    estimatedTotal,
  }
}

// Generate price breakdown for one document.
export function getItemPriceLines(printConfig, estimate) {
  const isPoster = printConfig.printType === 'poster'

  const color =
    PRINT_CONFIG.colorOptions.find(
      (c) => c.id === printConfig.color
    ) || PRINT_CONFIG.colorOptions[0]

  const lines = []

  if (isPoster) {
    lines.push({
      key: 'printing',
      label: `Poster printing (${color.id === 'color' ? 'Colour' : 'B&W'}, ${printConfig.paperSize}) × ${estimate.selectedPages} × ${printConfig.copies}`,
      amount: estimate.printingCost,
    })

    if (estimate.finishCost > 0) {
      const finish = PRINT_CONFIG.posterFinishOptions.find(
        (f) => f.id === printConfig.posterFinish
      )

      lines.push({
        key: 'finish',
        label: `Finish: ${finish ? finish.label.split(' (')[0] : 'Special'}`,
        amount: estimate.finishCost,
      })
    }
  } else {
    lines.push({
      key: 'printing',
      label: `${estimate.sidesPerCopy} ${estimate.sidesPerCopy === 1 ? 'side' : 'sides'} × ${printConfig.copies} ${printConfig.copies === 1 ? 'copy' : 'copies'} (${color.id === 'color' ? 'Colour' : 'B&W'}, ${printConfig.sides === 'double' ? 'double' : 'single'}-sided, ${printConfig.paperSize})`,
      amount: estimate.printingCost,
    })

    if (estimate.bindingCost > 0) {
      const binding = PRINT_CONFIG.bindingOptions.find(
        (b) => b.id === printConfig.binding
      )

      lines.push({
        key: 'binding',
        label: `${binding ? binding.label.split(' (')[0] : 'Binding'} × ${printConfig.copies}`,
        amount: estimate.bindingCost,
      })
    }
  }

  return lines
}

// Calculate totals for the complete order.
export function calculateOrderTotals(items) {
  const list = Array.isArray(items) ? items : []

  const subtotal = round2(
    list.reduce(
      (sum, item) => sum + (item.estimate?.estimatedTotal || 0),
      0
    )
  )

  const serviceFee =
    list.length > 0
      ? round2(ORDER_PRICING.serviceFee)
      : 0

  const total = round2(subtotal + serviceFee)

  const totalCopies = list.reduce(
    (sum, item) => sum + (item.printConfig?.copies || 1),
    0
  )

  const totalSheets = list.reduce(
    (sum, item) => sum + (item.estimate?.totalPhysicalSheets || 0),
    0
  )

  const meetsMinimum =
    total >= ORDER_PRICING.minimumOrderAmount

  return {
    currency: ORDER_PRICING.currency,
    itemCount: list.length,
    totalCopies,
    totalSheets,
    subtotal,
    serviceFee,
    total,
    minimumOrderAmount: ORDER_PRICING.minimumOrderAmount,
    meetsMinimum,
  }
}
