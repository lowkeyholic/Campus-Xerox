// Common navigation used by the sidebar, mobile drawer and dashboard quick actions.
// To activate a future feature: set status to 'active', add its route in routes/index.jsx,
// and build its page under src/pages/student/.
import { LayoutDashboard, UserRound, Bell, UploadCloud, FolderOpen, SlidersHorizontal, ShoppingCart, CreditCard, ListOrdered } from 'lucide-react'
import { ROUTES } from '../routes/routeConfig'

export const MAIN_NAV = [
  { key: 'dashboard', label: 'Dashboard', path: ROUTES.dashboard, icon: LayoutDashboard, status: 'active' },
  { key: 'profile', label: 'Profile', path: ROUTES.profile, icon: UserRound, status: 'active' },
  { key: 'notifications', label: 'Notifications', path: ROUTES.notifications, icon: Bell, status: 'active' },
]

// Features owned by Parts B-D.
// Part B activates: upload, shopFiles, configurePrint.
// Part C activates: cart, payments (checkout), queue (orders & tracking).
export const FEATURE_NAV = [
  { key: 'upload', label: 'Upload documents', path: ROUTES.upload, icon: UploadCloud, status: 'active', description: 'Upload your own PDFs or images for printing.' },
  { key: 'shopFiles', label: 'Browse shop files', path: ROUTES.shopFiles, icon: FolderOpen, status: 'active', description: 'Find notes, manuals and papers shared by the shop.' },
  { key: 'configurePrint', label: 'Configure printing', path: ROUTES.configurePrint, icon: SlidersHorizontal, status: 'active', description: 'Choose copies, colour, sides, binding and poster options.' },
  { key: 'cart', label: 'Cart', path: ROUTES.cart, icon: ShoppingCart, status: 'active', description: 'Review your print jobs before ordering.' },
  { key: 'payments', label: 'Checkout & payment', path: ROUTES.checkout, icon: CreditCard, status: 'active', description: 'Confirm your order and choose how to pay.' },
  { key: 'queue', label: 'My orders & queue', path: ROUTES.queue, icon: ListOrdered, status: 'active', description: 'See your token, order status and history.' },
]