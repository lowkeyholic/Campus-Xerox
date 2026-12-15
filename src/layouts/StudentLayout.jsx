
import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { LogOut, Menu, X } from 'lucide-react'
import Logo from '../components/Logo'
import SidebarNav from '../components/SidebarNav'
import OfflineBanner from '../components/OfflineBanner'
import { useAuth } from '../context/AuthContext'
import { ROUTES } from '../routes/routeConfig'

export default function StudentLayout() {
  const [open, setOpen] = useState(false)
  const { student, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await logout()
      navigate(ROUTES.login, { replace: true })
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const panel = (
    <div className="flex h-full flex-col bg-navy-800">
      <div className="flex items-center justify-between px-5 py-5">
        <Logo light />
        <button
          className="text-white lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        >
          <X size={22} />
        </button>
      </div>

      <SidebarNav onNavigate={() => setOpen(false)} />

      <div className="border-t border-navy-700 p-4">
        <p className="truncate text-sm font-semibold text-white">
          {student?.fullName}
        </p>
        <p className="mb-3 text-xs text-navy-200">
          {student?.studentId}
        </p>
        <button
          onClick={handleLogout}
          className="btn w-full bg-navy-700 text-white hover:bg-navy-600"
        >
          <LogOut size={16} aria-hidden="true" />
          Log out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-full flex-col">
      <OfflineBanner />

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 lg:block">
          {panel}
        </aside>

        {open && (
          <div
            className="fixed inset-0 z-40 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <div
              className="absolute inset-0 bg-navy-900/60"
              onClick={() => setOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 w-72 max-w-[85%]">
              {panel}
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-1.5 text-navy-800 hover:bg-slate-100"
            >
              <Menu size={22} />
            </button>
            <Logo />
          </header>

          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-5xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
