// DEMO student records kept in localStorage.
// FUTURE: replace the bodies with Supabase calls but keep these function signatures,
// so pages and the AuthContext do not need to change.
import { storage } from './storage'
import { formatStudentId } from '../utils/studentId'
import { normalizePhone, normalizeUsn, validateRegistration } from '../utils/validators'

export const STUDENTS_KEY = 'cx_demo_students'
export const COUNTER_KEY = 'cx_demo_student_counters'

export const listStudents = () => storage.get(STUDENTS_KEY, [])

export function findStudentByUsn(usn) {
  const u = normalizeUsn(usn)
  return listStudents().find((s) => s.usn === u) || null
}
export function findStudentByPhone(phone) {
  const p = normalizePhone(phone)
  return listStudents().find((s) => s.phone === p) || null
}
export function findStudentById(id) {
  return listStudents().find((s) => s.studentId === id) || null
}
/** Finds a student by phone number or USN (whichever the user typed). */
export function findStudentByIdentifier(identifier) {
  const text = String(identifier || '').trim()
  if (!text) return null
  return findStudentByUsn(text) || findStudentByPhone(text)
}

function nextStudentId(year) {
  const counters = storage.get(COUNTER_KEY, {})
  const next = (counters[year] || 0) + 1
  storage.set(COUNTER_KEY, { ...counters, [year]: next })
  return formatStudentId(year, next)
}

/** Returns { ok: true, student } or { ok: false, errors: { field: message } } */
export function registerStudent(values) {
  const errors = validateRegistration(values)
  if (Object.keys(errors).length) return { ok: false, errors }
  if (findStudentByUsn(values.usn)) return { ok: false, errors: { usn: 'This USN is already registered. Log in instead.' } }
  if (findStudentByPhone(values.phone)) return { ok: false, errors: { phone: 'This phone number is already registered. Log in instead.' } }

  const now = new Date()
  const student = {
    studentId: nextStudentId(now.getFullYear()),
    fullName: values.fullName.trim(),
    phone: normalizePhone(values.phone),
    usn: normalizeUsn(values.usn),
    department: values.department,
    semester: Number(values.semester),
    email: (values.email || '').trim(),
    phoneVerified: false, // no OTP in Part A
    createdAt: now.toISOString(),
  }
  storage.set(STUDENTS_KEY, [...listStudents(), student])
  return { ok: true, student }
}
