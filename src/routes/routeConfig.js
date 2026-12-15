// Single source of truth for URLs. Add new paths here (Parts B-D), never hardcode them in components.
export const ROUTES = {
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  profile: '/profile',
  notifications: '/notifications',
  // Upcoming modules. Their pages are not built in Part A.
  upload: '/upload',
  shopFiles: '/shop-files',
  configurePrint: '/configure-print',
  cart: '/cart',
  checkout: '/checkout',
  payments: '/payments', // kept for compatibility; redirects to checkout
  queue: '/queue', // order history & tracking
  orderConfirmation: '/order-confirmation/:orderId',
  adminLogin: '/admin/login',
  adminDashboard: '/admin',
  adminQueue: '/admin/queue',
  adminCompleted: '/admin/completed',
  adminFiles: '/admin/files',
  adminPricing: '/admin/pricing',
}

// Builds a concrete URL for the confirmation page of an order.
export const orderConfirmationPath = (orderId) => ROUTES.orderConfirmation.replace(':orderId', encodeURIComponent(orderId))
