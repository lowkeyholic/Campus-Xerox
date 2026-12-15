import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout'
import FormField from '../../components/FormField'
import { useAuth } from '../../context/AuthContext'
import { ROUTES } from '../../routes/routeConfig'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }

    setLoading(true)

    try {
      const result = await login(email.trim(), password)

      if (!result.ok) {
        setError(result.message || 'Login failed.')
        return
      }

      navigate(
        location.state?.from?.pathname || ROUTES.dashboard,
        { replace: true }
      )
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Log in"
      subtitle="Enter your registered email and password."
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormField
          id="email"
          label="Email address"
          required
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setError('')
          }}
          autoComplete="email"
        />

        <div>
          <FormField
            id="password"
            label="Password"
            required
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError('')
            }}
            autoComplete="current-password"
          />

          <div className="mt-2 text-right">
            <Link
              to="/forgot-password"
              className="text-sm font-semibold text-navy-700 underline"
            >
              Forgot Password?
            </Link>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full"
        >
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-3 text-center text-sm">
        <Link
          to="/admin/login"
          className="font-semibold text-navy-700 underline"
        >
          Shop admin? Admin login
        </Link>
      </p>

      <p className="mt-5 text-center text-sm text-slate-600">
        New student?{' '}
        <Link
          to={ROUTES.register}
          className="font-semibold text-navy-700 underline"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}