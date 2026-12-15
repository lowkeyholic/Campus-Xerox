import { VALIDATION, DEPARTMENTS, SEMESTERS } from '../config/appConfig'

export const normalizePhone = (value = '') => {
  const digits = String(value).replace(/[\s()-]/g, '').replace(/^\+/, '')
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1)
  return digits
}

export const normalizeUsn = (value = '') => {
  const v = String(value).trim().replace(/\s+/g, '')
  return VALIDATION.usn.uppercase ? v.toUpperCase() : v
}

export const isValidPhone = (value) => new RegExp(VALIDATION.phone.pattern).test(normalizePhone(value))
export const isValidUsn = (value) => new RegExp(VALIDATION.usn.pattern).test(normalizeUsn(value))
export const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim())

/** Returns an object of { field: message }. Empty object means valid. */
export function validateRegistration(values) {
  const errors = {}
  const name = (values.fullName || '').trim()
  if (!name) errors.fullName = 'Full name is required.'
  else if (name.length < VALIDATION.name.minLength || name.length > VALIDATION.name.maxLength)
    errors.fullName = `Name must be ${VALIDATION.name.minLength}-${VALIDATION.name.maxLength} characters.`
  else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(name)) errors.fullName = 'Name can contain letters, spaces, dots, hyphens and apostrophes only.'

  if (!String(values.phone || '').trim()) errors.phone = 'Phone number is required.'
  else if (!isValidPhone(values.phone)) errors.phone = VALIDATION.phone.message

  if (!String(values.usn || '').trim()) errors.usn = 'USN is required.'
  else if (!isValidUsn(values.usn)) errors.usn = VALIDATION.usn.message

  if (!values.department) errors.department = 'Select your department.'
  else if (!DEPARTMENTS.includes(values.department)) errors.department = 'Select a department from the list.'

  if (!values.semester) errors.semester = 'Select your semester.'
  else if (!SEMESTERS.includes(Number(values.semester))) errors.semester = 'Select a semester from the list.'

  if (String(values.email || '').trim() && !isValidEmail(values.email)) errors.email = 'Enter a valid email address or leave it blank.'
  return errors
}
