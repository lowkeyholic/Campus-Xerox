
import { supabase } from '../lib/supabase'
import { getCartItems, clearCart } from './cartService'
import { calculateOrderTotals } from './pricingService'
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  ORDER_PRICING,
} from '../config/appConfig'

export const ORDERS_KEY = 'cx_demo_orders'
export const ORDER_COUNTER_KEY = 'cx_demo_order_counters'

export const STATUS_FLOW = ['placed', 'accepted', 'printing', 'ready', 'completed']
export const ACTIVE_STATUSES = ['placed', 'accepted', 'printing', 'ready']

const pad = (value, length = 4) =>
  String(value).padStart(length, '0')

async function getAuthenticatedUser() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw error

  if (!data.user) {
    throw new Error('Please sign in to continue.')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', data.user.id)
    .maybeSingle()

  if (profileError) throw profileError

  return {
    ...data.user,
    role: profile?.role || 'student',
  }
}

async function getStudentProfiles(studentIds) {
  const uniqueIds = [...new Set(studentIds.filter(Boolean))]

  if (!uniqueIds.length) return {}

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, usn, phone, department, semester')
    .in('id', uniqueIds)

  if (error) throw error

  return Object.fromEntries(
    (data || []).map((profile) => [
      profile.id,
      {
        studentId: profile.id,
        fullName: profile.full_name || '',
        name: profile.full_name || '',
        usn: profile.usn || '',
        phone: profile.phone || '',
        department: profile.department || '',
        semester: profile.semester || '',
      },
    ])
  )
}

function mapOrder(row, studentProfile = null) {
  const isOnline = row.payment_method === 'online'

  return {
    id: row.id,
    token: `CX-${pad(row.token_number)}`,
    tokenNumber: row.token_number,
    studentId: row.student_id,
    student: studentProfile,

    items: row.items || [],

    pricing: {
      currency: ORDER_PRICING.currency,
      itemCount: (row.items || []).length,
      totalCopies: (row.items || []).reduce(
        (sum, item) => sum + Number(item.printConfig?.copies || 0),
        0
      ),
      totalSheets: (row.items || []).reduce(
        (sum, item) => sum + Number(item.estimate?.totalPhysicalSheets || 0),
        0
      ),
      subtotal: Number(row.subtotal),
      serviceFee: Number(row.service_fee),
      total: Number(row.total),
    },

    payment: {
      method: isOnline ? 'online_demo' : 'cod',
      status: row.payment_status,
      isDemo: isOnline,
      reference: null,
      paidAt: null,
    },

    status: row.status,
    statusHistory: [
      {
        status: row.status,
        at: row.created_at,
      },
    ],

    createdAt: row.created_at,
    updatedAt: row.created_at,
  }
}

export const getStatusMeta = (id) =>
  ORDER_STATUSES.find((status) => status.id === id) || ORDER_STATUSES[0]

export const getPaymentMethodMeta = (id) =>
  PAYMENT_METHODS.find((method) => method.id === id) || PAYMENT_METHODS[0]

export const getPaymentStatusMeta = (id) =>
  PAYMENT_STATUSES.find((status) => status.id === id) || PAYMENT_STATUSES[0]

/**
 * Creates an order in Supabase from the current student's cart.
 */
export async function createOrderFromCart(
  student,
  {
    paymentMethod = 'cod',
    demoPaymentSucceeded = true,
  } = {}
) {
  try {
    const user = await getAuthenticatedUser()

    if (!student) {
      return { ok: false, error: 'Please log in to place an order.' }
    }

    const method = PAYMENT_METHODS.find(
      (item) => item.id === paymentMethod
    )

    if (!method) {
      return { ok: false, error: 'Please choose a valid payment method.' }
    }

    const cartItems = await getCartItems(user.id)

    if (!cartItems.length) {
      return { ok: false, error: 'Your cart is empty.' }
    }

    const pricing = calculateOrderTotals(cartItems)

    if (!pricing.meetsMinimum) {
      return {
        ok: false,
        error: `Minimum order amount is ${ORDER_PRICING.currencySymbol}${pricing.minimumOrderAmount}.`,
      }
    }

    if (method.id === 'online_demo' && !demoPaymentSucceeded) {
      return {
        ok: false,
        error: 'Payment was not completed. No order was placed.',
      }
    }

    const databasePaymentMethod =
      method.id === 'online_demo' ? 'online' : 'cod'

    // Online test payments remain pending until independently verified.
    const orderPayload = {
      student_id: user.id,
      items: cartItems,
      subtotal: pricing.subtotal,
      service_fee: pricing.serviceFee,
      total: pricing.total,
      payment_method: databasePaymentMethod,
      payment_status: 'pending',
      status: 'placed',
    }

    const { data, error } = await supabase
      .from('orders')
      .insert(orderPayload)
      .select('*')
      .single()

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not save your order.',
      }
    }

    await clearCart(user.id)

    return {
      ok: true,
      order: {
        ...mapOrder(data, {
          studentId: user.id,
          fullName: student.fullName,
          name: student.fullName,
          phone: student.phone,
          usn: student.usn,
          department: student.department,
          semester: student.semester,
        }),
      },
    }
  } catch (error) {
    return {
      ok: false,
      error: error.message || 'Something went wrong while placing your order.',
    }
  }
}

/**
 * Admin: reads all orders.
 * Student: reads only their own orders.
 */
export async function getAllOrders() {
  const user = await getAuthenticatedUser()

  let query = supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })

  if (user.role !== 'admin') {
    query = query.eq('student_id', user.id)
  }

  const { data, error } = await query

  if (error) throw error

  const rows = data || []
  const profiles = await getStudentProfiles(
    rows.map((order) => order.student_id)
  )

  return rows.map((row) =>
    mapOrder(row, profiles[row.student_id] || null)
  )
}

/**
 * Student order history always stays limited to that student.
 */
export async function getStudentOrders(studentId) {
  const user = await getAuthenticatedUser()

  if (studentId && studentId !== user.id) {
    throw new Error('You can only view your own orders.')
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('student_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error

  const rows = data || []
  const profiles = await getStudentProfiles([user.id])

  return rows.map((row) =>
    mapOrder(row, profiles[user.id] || null)
  )
}

export async function getRecentOrders(studentId, limit = 5) {
  const orders = await getStudentOrders(studentId)
  return orders.slice(0, limit)
}

export async function getOrderById(orderId) {
  const user = await getAuthenticatedUser()

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  if (user.role !== 'admin' && data.student_id !== user.id) {
    return null
  }

  const profiles = await getStudentProfiles([data.student_id])

  return mapOrder(data, profiles[data.student_id] || null)
}

export async function getQueuePosition(orderId) {
  const order = await getOrderById(orderId)

  if (!order || !ACTIVE_STATUSES.includes(order.status)) {
    return null
  }

  const orders = await getAllOrders()

  const ahead = orders.filter(
    (item) =>
      ACTIVE_STATUSES.includes(item.status) &&
      item.createdAt < order.createdAt
  ).length

  return ahead + 1
}

/**
 * Only admins can update order statuses.
 */
export async function updateOrderStatus(orderId, newStatus) {
  if (!ORDER_STATUSES.some((status) => status.id === newStatus)) {
    return { ok: false, error: 'Unknown order status.' }
  }

  try {
    const user = await getAuthenticatedUser()

    if (user.role !== 'admin') {
      return {
        ok: false,
        error: 'Only administrators can update order status.',
      }
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId)
      .select('*')
      .single()

    if (error) throw error

    const profiles = await getStudentProfiles([data.student_id])

    return {
      ok: true,
      order: mapOrder(data, profiles[data.student_id] || null),
    }
  } catch (error) {
    return {
      ok: false,
      error: error.message || 'Could not update order status.',
    }
  }
}

export const canCancelOrder = (order) =>
  order?.status === 'placed' || order?.status === 'accepted'

export async function cancelOrder(orderId) {
  const user = await getAuthenticatedUser()

  if (user.role !== 'admin') {
    return {
      ok: false,
      error: 'Please contact the shop to cancel this order.',
    }
  }

  const order = await getOrderById(orderId)

  if (!order) return { ok: false, error: 'Order not found.' }

  if (!canCancelOrder(order)) {
    return {
      ok: false,
      error: 'This order can no longer be cancelled.',
    }
  }

  return updateOrderStatus(orderId, 'cancelled')
}

export async function advanceOrderStatusDemo(orderId) {
  const user = await getAuthenticatedUser()

  if (user.role !== 'admin') {
    return {
      ok: false,
      error: 'Only administrators can update order status.',
    }
  }

  const order = await getOrderById(orderId)

  if (!order) return { ok: false, error: 'Order not found.' }

  const index = STATUS_FLOW.indexOf(order.status)

  if (index === -1 || index === STATUS_FLOW.length - 1) {
    return {
      ok: false,
      error: 'This order cannot be advanced further.',
    }
  }

  return updateOrderStatus(orderId, STATUS_FLOW[index + 1])
}

export async function getNotifications(studentId) {
  const orders = await getStudentOrders(studentId)

  return orders.map((order) => ({
    id: `${order.id}_${order.status}`,
    orderId: order.id,
    token: order.token,
    status: order.status,
    title: `Order ${order.token}: ${getStatusMeta(order.status).label}`,
    message: getStatusMeta(order.status).description,
    at: order.createdAt,
  }))
}

/**
 * Only admins can update payment status.
 * A real payment integration must verify payments on a trusted server.
 */
export async function updateOrderPaymentStatus(
  orderId,
  paymentStatus
) {
  if (!['paid', 'pending', 'failed', 'cancelled'].includes(paymentStatus)) {
    return { ok: false, error: 'Unsupported payment status.' }
  }

  try {
    const user = await getAuthenticatedUser()

    if (user.role !== 'admin') {
      return {
        ok: false,
        error: 'Only administrators can update payment status.',
      }
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ payment_status: paymentStatus })
      .eq('id', orderId)
      .select('*')
      .single()

    if (error) throw error

    const profiles = await getStudentProfiles([data.student_id])

    return {
      ok: true,
      order: mapOrder(data, profiles[data.student_id] || null),
    }
  } catch (error) {
    return {
      ok: false,
      error: error.message || 'Could not update payment status.',
    }
  }
}
