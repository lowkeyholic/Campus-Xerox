// DEMO login: matches a phone/USN against local demo records. NOT real authentication.
// FUTURE: replace with Supabase Auth (e.g. phone OTP). Keep the same exported functions.
import { storage } from './storage'
import { findStudentById, findStudentByIdentifier } from './studentService'

export const SESSION_KEY = 'cx_demo_session'

export function login(identifier) {
  const student = findStudentByIdentifier(identifier)
  if (!student) return { ok: false, error: 'No student found with this phone number or USN. Register first.' }
  storage.set(SESSION_KEY, { studentId: student.studentId })
  return { ok: true, student }
}

export function logout() { storage.remove(SESSION_KEY) }

export function getCurrentStudent() {
  const session = storage.get(SESSION_KEY, null)
  return session ? findStudentById(session.studentId) : null
}
