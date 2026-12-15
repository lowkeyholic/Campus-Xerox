import Logo from '../components/Logo'
import OfflineBanner from '../components/OfflineBanner'

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-full flex-col">
      <OfflineBanner />
      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center"><Logo /></div>
          <div className="card p-6 sm:p-8">
            <h1 className="text-xl font-bold text-navy-900">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
