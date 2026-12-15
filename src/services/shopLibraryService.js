import { storage } from './storage'

// Mock College Xerox Shop File Library (Part B).
// Member D will later build admin controls to add/update/delete shop files in Supabase.
// FUTURE: Replace with Supabase table 'shop_files' + Storage bucket 'shop-library'.

export const SHOP_CATEGORIES = [
  'All Categories',
  'Question Papers',
  'Lab Manuals',
  'Lecture Notes',
  'Forms & Templates',
]

const DEFAULT_SHOP_FILES = [
  {
    id: 'shop_001',
    sourceType: 'shop',
    name: 'VTU_BCS401_Analysis_Design_Algorithms_Notes.pdf',
    title: 'Design & Analysis of Algorithms — Complete Module 1–5 Notes',
    category: 'Lecture Notes',
    department: 'Computer Science & Engineering',
    semester: 4,
    fileKind: 'pdf',
    mimeType: 'application/pdf',
    pageCount: 68,
    sizeLabel: '4.2 MB',
    updatedAt: '2026-09-12',
    recommendedConfig: {
      printType: 'normal',
      sides: 'double',
      color: 'bw',
      binding: 'spiral',
      pagesPerSheet: 2,
    },
    previewSummary:
      'Includes Asymptotic Notations, Divide & Conquer, Greedy Method, Dynamic Programming, Backtracking, and Branch & Bound with solved VTU problems.',
  },
  {
    id: 'shop_002',
    sourceType: 'shop',
    name: 'OS_Lab_Manual_2026_Edition.pdf',
    title: 'Operating Systems Laboratory Manual (with Viva Questions)',
    category: 'Lab Manuals',
    department: 'Computer Science & Engineering',
    semester: 4,
    fileKind: 'pdf',
    mimeType: 'application/pdf',
    pageCount: 44,
    sizeLabel: '3.1 MB',
    updatedAt: '2026-09-18',
    recommendedConfig: {
      printType: 'normal',
      sides: 'single',
      color: 'bw',
      binding: 'spiral',
      pagesPerSheet: 1,
    },
    previewSummary:
      'Contains 10 Unix/Linux C shell & scheduling lab programs, sample inputs/outputs, observation record templates, and 50 viva questions.',
  },
  {
    id: 'shop_003',
    sourceType: 'shop',
    name: 'Engineering_Mathematics_IV_PYQ_Bundle.pdf',
    title: 'Engineering Mathematics-IV Solved Question Papers (2022–2026)',
    category: 'Question Papers',
    department: 'All Branches',
    semester: 4,
    fileKind: 'pdf',
    mimeType: 'application/pdf',
    pageCount: 52,
    sizeLabel: '2.8 MB',
    updatedAt: '2026-10-02',
    recommendedConfig: {
      printType: 'normal',
      sides: 'double',
      color: 'bw',
      binding: 'none',
      pagesPerSheet: 2,
    },
    previewSummary:
      'Step-by-step solutions covering Complex Variables, Conformal Mapping, Joint Probability Distributions, and Sampling Theory.',
  },
  {
    id: 'shop_004',
    sourceType: 'shop',
    name: 'Final_Year_Project_Synopsis_Format.pdf',
    title: 'Official College Project Synopsis & Cover Page Template',
    category: 'Forms & Templates',
    department: 'All Branches',
    semester: 7,
    fileKind: 'pdf',
    mimeType: 'application/pdf',
    pageCount: 8,
    sizeLabel: '640 KB',
    updatedAt: '2026-08-25',
    recommendedConfig: {
      printType: 'normal',
      sides: 'single',
      color: 'color',
      binding: 'soft',
      pagesPerSheet: 1,
    },
    previewSummary:
      'Approved college title sheet, certificate page, declaration format, margin guidelines, and IEEE reference formatting template.',
  },
  {
    id: 'shop_005',
    sourceType: 'shop',
    name: 'AIML_Neural_Networks_Architecture_Chart.png',
    title: 'Deep Learning & CNN Architecture Reference Poster',
    category: 'Lecture Notes',
    department: 'Artificial Intelligence & Machine Learning',
    semester: 6,
    fileKind: 'image',
    mimeType: 'image/png',
    pageCount: 1,
    sizeLabel: '5.6 MB',
    updatedAt: '2026-10-10',
    recommendedConfig: {
      printType: 'poster',
      paperSize: 'A3',
      sides: 'single',
      color: 'color',
      binding: 'none',
      pagesPerSheet: 1,
    },
    previewSummary:
      'High-resolution visual diagram comparing Perceptron, MLP, CNN, RNN, LSTM, and Transformer blocks for lab/project display.',
  },
  {
    id: 'shop_006',
    sourceType: 'shop',
    name: 'No_Dues_And_Bonafide_Application_Form.pdf',
    title: 'Student No-Dues Clearance & Bonafide Request Form',
    category: 'Forms & Templates',
    department: 'All Branches',
    semester: 1,
    fileKind: 'pdf',
    mimeType: 'application/pdf',
    pageCount: 2,
    sizeLabel: '310 KB',
    updatedAt: '2026-07-30',
    recommendedConfig: {
      printType: 'normal',
      sides: 'double',
      color: 'bw',
      binding: 'none',
      pagesPerSheet: 1,
    },
    previewSummary:
      'Official office counter form for semester clearance signatures, library verification, and bonafide certificate requests.',
  },
]

const SHOP_FILES_KEY = 'cx_demo_shop_files'
function readShopFiles() { return storage.get(SHOP_FILES_KEY, DEFAULT_SHOP_FILES) }
function writeShopFiles(files) { storage.set(SHOP_FILES_KEY, files) }

export async function getShopFiles({ query = '', category = 'All Categories' } = {}) {
  const q = query.trim().toLowerCase()
  return readShopFiles().filter((file) => {
    const matchesCategory = category === 'All Categories' || file.category === category
    if (!matchesCategory) return false
    if (!q) return true
    return (
      file.title.toLowerCase().includes(q) ||
      file.name.toLowerCase().includes(q) ||
      file.department.toLowerCase().includes(q) ||
      file.category.toLowerCase().includes(q)
    )
  })
}

export async function getShopFileById(fileId) {
  return readShopFiles().find((f) => f.id === fileId) || null
}

export async function addShopFile(file) {
  const files = readShopFiles()
  const record = {
    id: `shop_${Date.now().toString(36)}`,
    sourceType: 'shop',
    name: file.name.trim(), title: (file.title || file.name).trim(),
    category: file.category, department: file.department || 'All Branches',
    semester: Number(file.semester) || 1, fileKind: file.fileKind || 'pdf',
    mimeType: file.mimeType || 'application/pdf', pageCount: Math.max(1, Number(file.pageCount) || 1),
    sizeLabel: file.sizeLabel || 'Demo reference', updatedAt: new Date().toISOString().slice(0, 10),
    reference: file.reference || 'Frontend demonstration reference',
    recommendedConfig: file.recommendedConfig || { printType: 'normal', sides: 'single', color: 'bw', binding: 'none', pagesPerSheet: 1 },
    previewSummary: file.previewSummary || 'Shop library item added in admin demonstration mode.',
  }
  writeShopFiles([record, ...files])
  return record
}

export async function deleteShopFile(fileId) {
  const files = readShopFiles()
  const next = files.filter((file) => file.id !== fileId)
  writeShopFiles(next)
  return next.length !== files.length
}


// Generates a lightweight downloadable summary/preview handout in browser demo mode
export function downloadShopFileDemo(file) {
  const content = [
    `CAMPUS XEROX — SHOP LIBRARY PREVIEW HANDOUT`,
    `============================================================`,
    `Title:       ${file.title}`,
    `File Name:   ${file.name}`,
    `Category:    ${file.category}`,
    `Department:  ${file.department} (Sem ${file.semester})`,
    `Pages:       ${file.pageCount} | Size: ${file.sizeLabel}`,
    `Updated:     ${file.updatedAt}`,
    ``,
    `SUMMARY:`,
    `${file.previewSummary}`,
    ``,
    `Note: This is a frontend demo preview file from Campus Xerox.`,
  ].join('\n')

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${file.name.replace(/\.[^.]+$/, '')}_preview.txt`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}