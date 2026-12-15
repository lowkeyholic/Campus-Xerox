
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import AuthLayout from '../../layouts/AuthLayout'
import FormField from '../../components/FormField'
import { useAuth } from '../../context/AuthContext'
import { DEPARTMENTS, SEMESTERS, VALIDATION } from '../../config/appConfig'
import { validateRegistration } from '../../utils/validators'
import { ROUTES } from '../../routes/routeConfig'

const EMPTY = {
  fullName: '',
  phone: '',
  usn: '',
  department: '',
  semester: '',
  email: '',
  password: '',
}

export default function RegisterPage() {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [created, setCreated] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [needsConfirmation, setNeedsConfirmation] = useState(false)

  const { register } = useAuth()

  const onChange = (e) => {
    const { name, value } = e.target

    setValues((v) => ({ ...v, [name]: value }))
    setErrors((er) => ({ ...er, [name]: undefined }))
    setSubmitError('')
  }

  const onBlur = (e) => {
    const msg = validateRegistration(values)[e.target.name]

    if (msg) {
      setErrors((er) => ({ ...er, [e.target.name]: msg }))
    }
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')

    const validationErrors = validateRegistration(values)

    if (!values.email.trim()) {
      validationErrors.email = 'Email address is required.'
    }

    if (values.password.length < 6) {
      validationErrors.password = 'Password must contain at least 6 characters.'
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setLoading(true)

    try {
      const result = await register(values)

      if (!result.ok) {
        setSubmitError(result.message || 'Registration failed.')
        return
      }

      setNeedsConfirmation(result.needsConfirmation)
      setCreated(true)
    } catch (err) {
      setSubmitError(err.message || 'Could not create your account.')
    } finally {
      setLoading(false)
    }
  }

  if (created) {
    return (
      <AuthLayout title="Registration complete">
        <div className="text-center">
          <CheckCircle2
            className="mx-auto text-emerald-600"
            size={44}
            aria-hidden="true"
          />

          <p className="mt-3 text-sm text-slate-600">
            Welcome, {values.fullName}! Your account has been created.
          </p>

          {needsConfirmation ? (
            <>
              <p className="my-4 text-sm text-amber-700">
                Email confirmation is enabled in Supabase. Please check your email before logging in.
              </p>
              <Link to={ROUTES.login} className="btn-primary w-full">
                Continue to log in
              </Link>
            </>
          ) : (
            <>
              <p className="my-4 text-sm text-emerald-700">
                You are successfully registered and logged in.
              </p>
              <Link to={ROUTES.dashboard} className="btn-primary w-full">
                Go to Dashboard
              </Link>
            </>
          )}
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Create your student account"
      subtitle="Register once to use the Campus Xerox shop."
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormField
          id="fullName"
          label="Full name"
          required
          value={values.fullName}
          onChange={onChange}
          onBlur={onBlur}
          error={errors.fullName}
          autoComplete="name"
        />

        <FormField
          id="phone"
          label="Phone number"
          required
          type="tel"
          inputMode="numeric"
          value={values.phone}
          onChange={onChange}
          onBlur={onBlur}
          error={errors.phone}
          hint="10-digit mobile number"
          autoComplete="tel"
        />

        <FormField
          id="usn"
          label="USN (University Seat Number)"
          required
          value={values.usn}
          onChange={onChange}
          onBlur={onBlur}
          error={errors.usn}
          hint={`Example: ${VALIDATION.usn.example}`}
          autoCapitalize="characters"
        />

        <FormField
          id="department"
          label="Department"
          required
          as="select"
          value={values.department}
          onChange={onChange}
          onBlur={onBlur}
          error={errors.department}
        >
          <option value="">Select department</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </FormField>

        <FormField
          id="semester"
          label="Semester"
          required
          as="select"
          value={values.semester}
          onChange={onChange}
          onBlur={onBlur}
          error={errors.semester}
        >
          <option value="">Select semester</option>
          {SEMESTERS.map((s) => (
            <option key={s} value={s}>Semester {s}</option>
          ))}
        </FormField>

        <FormField
          id="email"
          label="Email address"
          required
          type="email"
          value={values.email}
          onChange={onChange}
          onBlur={onBlur}
          error={errors.email}
          autoComplete="email"
        />

        <FormField
          id="password"
          label="Create password"
          required
          type="password"
          value={values.password}
          onChange={onChange}
          error={errors.password}
          hint="At least 6 characters"
          autoComplete="new-password"
        />

        {submitError && (
          <p role="alert" className="text-sm text-red-600">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full"
        >
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        Already registered?{' '}
        <Link
          to={ROUTES.login}
          className="font-semibold text-navy-700 underline"
        >
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
