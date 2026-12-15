import { storage } from './storage'

export const ADMIN_SESSION_KEY = 'cx_demo_admin_session'
export const ADMIN_DEMO_CREDENTIALS = { username: 'admin@campusxerox.demo', password: 'Admin@123' }

export function adminLogin(username, password) {
  if (username.trim().toLowerCase() !== ADMIN_DEMO_CREDENTIALS.username || password !== ADMIN_DEMO_CREDENTIALS.password) {
    return { ok: false, error: 'Invalid demo admin credentials.' }
  }
  const session = { role: 'admin', username: ADMIN_DEMO_CREDENTIALS.username, loggedInAt: new Date().toISOString() }
  storage.set(ADMIN_SESSION_KEY, session)
  return { ok: true, admin: session }
}
export function getAdminSession() { return storage.get(ADMIN_SESSION_KEY, null) }
export function adminLogout() { storage.remove(ADMIN_SESSION_KEY) }
export function isAdminAuthenticated() { return getAdminSession()?.role === 'admin' }
