
// Central application configuration.

export const APP_NAME = 'Campus Xerox'

// Student validation rules.
export const VALIDATION = {
  usn: {
    pattern: '^[A-Za-z0-9]{6,15}$',
    example: '1AB22CS001',
    message: 'Enter your USN using 6 to 15 letters and digits only (no spaces).',
    uppercase: true,
  },

  phone: {
    pattern: '^[6-9]\\d{9}$',
    message: 'Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.',
  },

  name: {
    minLength: 2,
    maxLength: 80,
  },
}

export const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Science & Engineering',
  'Electronics & Communication',
  'Electrical & Electronics',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence & Machine Learning',
  'MBA',
  'MCA',
  'Other',
]

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8]

// Document upload configuration.
export const UPLOAD_RULES = {
  maxFileSizeMB: 50,

  acceptedMimeTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp',
  ],

  acceptedExtensionsLabel: 'PDF, DOC, DOCX, JPG, PNG, WEBP (max 50 MB per file)',
}

// Printing options.
export const PRINT_CONFIG = {
  printTypes: [
    {
      id: 'normal',
      label: 'Normal Document Printing',
      description: 'Standard notes, assignments, lab records & papers',
    },
    {
      id: 'poster',
      label: 'Poster / Chart Printing',
      description: 'Large-format presentations, event posters & diagrams',
    },
  ],

  paperSizes: {
    normal: [
      { id: 'A4', label: 'A4 (210 × 297 mm)', multiplier: 1 },
      { id: 'Letter', label: 'US Letter (216 × 279 mm)', multiplier: 1 },
      { id: 'A3', label: 'A3 (297 × 420 mm)', multiplier: 2 },
    ],

    poster: [
      { id: 'A3', label: 'A3 Poster (297 × 420 mm)', multiplier: 1 },
      { id: 'A2', label: 'A2 (420 × 594 mm)', multiplier: 1.8 },
      { id: 'A1', label: 'A1 (594 × 841 mm)', multiplier: 3 },
    ],
  },

  bindingOptions: [
    { id: 'none', label: 'No Binding (Loose / Stapled)', fee: 0 },
    { id: 'spiral', label: 'Spiral Binding', fee: 25 },
    { id: 'soft', label: 'Soft Cover / Tape Binding', fee: 35 },
    { id: 'hard', label: 'Hardbound (Project / Thesis)', fee: 120 },
  ],

  sidesOptions: [
    {
      id: 'single',
      label: 'Single-Sided',
      rateMultiplier: 1,
    },
    {
      id: 'double',
      label: 'Double-Sided (Front & Back)',
      rateMultiplier: 1,
    },
  ],

  colorOptions: [
    {
      id: 'bw',
      label: 'Black & White',
      ratePerSide: 1.5,
      posterBaseRate: 30,
    },
    {
      id: 'color',
      label: 'Full Colour',
      ratePerSide: 8,
      posterBaseRate: 90,
    },
  ],

  pagesPerSheetOptions: [1, 2, 4],

  posterFinishOptions: [
    { id: 'matte', label: 'Matte Heavy Paper (170 GSM)', fee: 0 },
    { id: 'glossy', label: 'Glossy Photo Paper (200 GSM)', fee: 25 },
    { id: 'laminated', label: 'Glossy + Lamination', fee: 45 },
  ],

  posterOrientationOptions: [
    { id: 'portrait', label: 'Portrait (Vertical)' },
    { id: 'landscape', label: 'Landscape (Horizontal)' },
  ],
}

// Order pricing configuration.
export const ORDER_PRICING = {
  currency: 'INR',
  currencySymbol: '₹',
  serviceFee: 0,
  minimumOrderAmount: 0,
  maxCopiesPerItem: 200,
}

// Order status configuration.
export const ORDER_STATUSES = [
  {
    id: 'placed',
    label: 'Placed',
    description: 'Order received. Waiting for the shop to accept it.',
    tone: 'slate',
  },
  {
    id: 'accepted',
    label: 'Accepted',
    description: 'The shop has accepted your order.',
    tone: 'blue',
  },
  {
    id: 'printing',
    label: 'Printing',
    description: 'Your documents are being printed.',
    tone: 'amber',
  },
  {
    id: 'ready',
    label: 'Ready for collection',
    description: 'Your order is ready. Show your token at the counter.',
    tone: 'green',
  },
  {
    id: 'completed',
    label: 'Completed',
    description: 'Order collected. Thank you!',
    tone: 'green',
  },
  {
    id: 'cancelled',
    label: 'Cancelled',
    description: 'This order was cancelled.',
    tone: 'red',
  },
]

// Payment methods.
export const PAYMENT_METHODS = [
  {
    id: 'cod',
    label: 'Pay at shop (Cash on Delivery)',
    short: 'Pay at shop (COD)',
    description: 'Pay in cash or UPI at the counter when you collect your prints.',
    isDemo: false,
  },
  {
    id: 'online_demo',
    label: 'Online payment (Demo mode)',
    short: 'Online (Demo)',
    description: 'Simulated payment. No real money is charged.',
    isDemo: true,
  },
]

// Payment statuses.
export const PAYMENT_STATUSES = [
  {
    id: 'pending',
    label: 'Payment pending',
    tone: 'amber',
  },
  {
    id: 'paid',
    label: 'Paid at shop',
    tone: 'green',
  },
  {
    id: 'demo_paid',
    label: 'Demo payment — no real money charged',
    tone: 'blue',
  },
  {
    id: 'cancelled',
    label: 'Payment cancelled',
    tone: 'red',
  },
]
