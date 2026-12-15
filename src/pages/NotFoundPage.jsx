import { Link } from 'react-router-dom'
import { ROUTES } from '../routes/routeConfig'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center p-6 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-slate-600">The page you opened does not exist.</p>
      <Link to={ROUTES.dashboard} className="btn-primary mt-5">Go to dashboard</Link>
    </div>
  )
}
