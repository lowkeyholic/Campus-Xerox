import { describe, it, expect, beforeEach } from 'vitest'
import {
  addStudentUpload,
  getStudentUploads,
  removeStudentUpload,
  validateUploadFile,
} from '../services/documentService'
import { getShopFiles } from '../services/shopLibraryService'
import {
  addToCart,
  calculatePrintEstimate,
  clearCart,
  getCartSummary,
  parsePageRangeCount,
} from '../services/cartService'

describe('Part B: Document Uploads, Shop Library, Print Config & Shared Cart', () => {
  const testStudentId = 'CX-2026-0099'

  beforeEach(async () => {
    await clearCart(testStudentId)
  })

  it('validates supported PDF/image files and rejects unsupported types', () => {
    const validPdf = new File(['%PDF-1.4 demo'], 'notes.pdf', { type: 'application/pdf' })
    const badExe = new File(['MZ'], 'virus.exe', { type: 'application/x-msdownload' })

    expect(validateUploadFile(validPdf).valid).toBe(true)
    expect(validateUploadFile(badExe).valid).toBe(false)
  })

  it('adds and removes student browser demo uploads', async () => {
    const file = new File(['demo image bytes'], 'poster.png', { type: 'image/png' })
    const added = await addStudentUpload(testStudentId, file)
    expect(added.name).toBe('poster.png')
    expect(added.fileKind).toBe('image')

    let list = await getStudentUploads(testStudentId)
    expect(list.some((u) => u.id === added.id)).toBe(true)

    await removeStudentUpload(testStudentId, added.id)
    list = await getStudentUploads(testStudentId)
    expect(list.some((u) => u.id === added.id)).toBe(false)
  })

  it('filters shop library files by category and search query', async () => {
    const all = await getShopFiles()
    expect(all.length).toBeGreaterThan(0)

    const labOnly = await getShopFiles({ category: 'Lab Manuals' })
    expect(labOnly.every((f) => f.category === 'Lab Manuals')).toBe(true)

    const searched = await getShopFiles({ query: 'Algorithms' })
    expect(searched.length).toBe(1)
  })

  it('distinguishes number of copies vs pages per sheet and calculates physical sheets accurately', () => {
    // 20-page document, 2 pages per sheet => 10 sides per copy.
    // Double-sided => 5 physical sheets per copy. 3 copies => 15 physical sheets.
    const estimate = calculatePrintEstimate(20, {
      printType: 'normal',
      paperSize: 'A4',
      sides: 'double',
      color: 'bw',
      binding: 'spiral',
      copies: 3,
      pagesPerSheet: 2,
      pageRangeMode: 'all',
      customPageRange: '',
    })

    expect(estimate.selectedPages).toBe(20)
    expect(estimate.sidesPerCopy).toBe(10)
    expect(estimate.physicalSheetsPerCopy).toBe(5)
    expect(estimate.totalPhysicalSheets).toBe(15)
    // Printing: 10 sides * 3 copies * ₹1.5 = ₹45; Spiral binding: ₹25 * 3 = ₹75 => Total ₹120
    expect(estimate.printingCost).toBe(45)
    expect(estimate.bindingCost).toBe(75)
    expect(estimate.estimatedTotal).toBe(120)
  })

  it('parses custom page ranges accurately', () => {
    expect(parsePageRangeCount('1-4, 7, 9-10', 12)).toEqual({
      valid: true,
      count: 7,
      error: null,
    })
    expect(parsePageRangeCount('1-20', 12).valid).toBe(false)
  })

  it('adds configured print jobs into the shared cart service for Part C', async () => {
    const [shopFile] = await getShopFiles()
    const item = await addToCart(testStudentId, {
      document: shopFile,
      printConfig: {
        printType: 'normal',
        paperSize: 'A4',
        sides: 'single',
        color: 'bw',
        binding: 'none',
        copies: 2,
        pagesPerSheet: 1,
        pageRangeMode: 'all',
        customPageRange: '',
        posterFinish: 'matte',
        posterOrientation: 'portrait',
        fitToPage: true,
        notes: 'Front desk pickup',
      },
    })

    expect(item.studentId).toBe(testStudentId)
    const summary = await getCartSummary(testStudentId)
    expect(summary.totalItems).toBe(1)
    expect(summary.totalCopies).toBe(2)
    expect(summary.totalAmount).toBeGreaterThan(0)
  })
})