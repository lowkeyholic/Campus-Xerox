
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ROUTES } from './routeConfig'

export default function AdminRoute() {
  const { student, isAuthenticated, loading } = useAuth()

  if (loading) {
    return <div className="p-6 text-center">Loading...</div>
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.adminLogin} replace />
  }

  if (student?.role !== 'admin') {
    return <Navigate to={ROUTES.dashboard} replace />
  }

  return <Outlet />
}
