import { describe, it, expect, beforeEach } from 'vitest'
import { validateRegistration, normalizePhone, isValidUsn } from '../utils/validators'
import { formatStudentId } from '../utils/studentId'
import { storage } from '../services/storage'
import { registerStudent, STUDENTS_KEY, COUNTER_KEY } from '../services/studentService'
import { login, logout, getCurrentStudent } from '../services/authService'

const valid = { fullName: 'Asha Rao', phone: '9876543210', usn: '1ab22cs001', department: 'MCA', semester: '3', email: '' }

beforeEach(() => { storage.remove(STUDENTS_KEY); storage.remove(COUNTER_KEY); logout() })

describe('validation', () => {
  it('accepts valid data (email optional)', () => expect(validateRegistration(valid)).toEqual({}))
  it('flags required fields', () => {
    const e = validateRegistration({})
    expect(Object.keys(e).sort()).toEqual(['department', 'fullName', 'phone', 'semester', 'usn'])
  })
  it('validates phone and normalises +91', () => {
    expect(validateRegistration({ ...valid, phone: '12345' }).phone).toBeTruthy()
    expect(normalizePhone('+91 98765 43210')).toBe('9876543210')
  })
  it('validates USN and email', () => {
    expect(isValidUsn('ab')).toBe(false)
    expect(validateRegistration({ ...valid, email: 'bad' }).email).toBeTruthy()
  })
})

describe('student id', () => {
  it('formats CX-YYYY-NNNN', () => expect(formatStudentId(2026, 1)).toBe('CX-2026-0001'))
})

describe('registration + demo login', () => {
  it('generates sequential unique IDs', () => {
    const a = registerStudent(valid), b = registerStudent({ ...valid, phone: '9876543211', usn: 'XYZ12345' })
    const y = new Date().getFullYear()
    expect(a.student.studentId).toBe(`CX-${y}-0001`)
    expect(b.student.studentId).toBe(`CX-${y}-0002`)
    expect(a.student.usn).toBe('1AB22CS001')
  })
  it('prevents duplicate USN and phone', () => {
    registerStudent(valid)
    expect(registerStudent({ ...valid, phone: '9000000000' }).errors.usn).toBeTruthy()
    expect(registerStudent({ ...valid, usn: 'OTHER123' }).errors.phone).toBeTruthy()
  })
  it('logs in by phone or USN, rejects unknown, logs out', () => {
    registerStudent(valid)
    expect(login('0000000000').ok).toBe(false)
    expect(login('1ab22cs001').ok).toBe(true)
    expect(getCurrentStudent().fullName).toBe('Asha Rao')
    logout()
    expect(getCurrentStudent()).toBe(null)
    expect(login('+91 9876543210').ok).toBe(true)
  })
})
