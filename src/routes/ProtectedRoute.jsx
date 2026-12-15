
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ROUTES } from './routeConfig'

export function ProtectedRoute({ role }) {
  const { student, isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <div className="p-6 text-center">Loading...</div>
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.login}
        replace
        state={{ from: location }}
      />
    )
  }

  if (role && student?.role !== role) {
    return <Navigate to={ROUTES.dashboard} replace />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { isAuthenticated, loading, student } = useAuth()

  if (loading) {
    return <div className="p-6 text-center">Loading...</div>
  }

  if (isAuthenticated) {
  return (
    <Navigate
      to={student?.role === 'admin' ? ROUTES.adminDashboard : ROUTES.dashboard}
      replace
    />
  )
}

  return <Outlet />
}
