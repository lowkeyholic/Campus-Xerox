
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout'
import FormField from '../../components/FormField'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login, logout } = useAuth()
  const navigate = useNavigate()

  const submit = async (e) => {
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

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', result.student.id)
        .maybeSingle()

      if (profileError) {
  await logout()
  throw profileError
}

      if (profile?.role !== 'admin') {
        await logout()
        setError('Access denied. This account is not a shop admin.')
        return
      }

      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not log in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Shop admin login"
      subtitle="Sign in with your authorised administrator account."
    >
      <form onSubmit={submit} className="space-y-4">
        <FormField
          id="admin-email"
          label="Admin email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />

        <FormField
          id="admin-password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full"
        >
          {loading ? 'Checking account...' : 'Log in as admin'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        <Link
          className="font-semibold text-navy-700 underline"
          to="/login"
        >
          Return to student login
        </Link>
      </p>
    </AuthLayout>
  )
}
