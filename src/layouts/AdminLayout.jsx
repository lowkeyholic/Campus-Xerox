
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ListOrdered,
  CheckCircle2,
  FolderOpen,
  IndianRupee,
  LogOut,
  Menu,
  X,
  Printer,
} from 'lucide-react'

import Logo from '../components/Logo'
import OfflineBanner from '../components/OfflineBanner'
import { useAuth } from '../context/AuthContext'
import { ROUTES } from '../routes/routeConfig'

const links = [
  ['/admin', 'Dashboard', LayoutDashboard, true],
  ['/admin/queue', 'Order queue', ListOrdered],
  ['/admin/completed', 'Completed orders', CheckCircle2],
  ['/admin/files', 'Shop file library', FolderOpen],
  ['/admin/pricing', 'Printing prices', IndianRupee],
]

export default function AdminLayout() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { student, logout } = useAuth()

  const leave = async () => {
    try {
      await logout()
      navigate(ROUTES.login, { replace: true })
    } catch (error) {
      console.error('Admin logout failed:', error)
    }
  }

  const nav = (
    <div className="flex h-full flex-col bg-navy-800">
      <div className="flex items-center justify-between px-5 py-5">
        <Logo light />
        <button
          className="text-white lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        >
          <X />
        </button>
      </div>

      <div className="px-5 pb-3 text-xs font-bold uppercase tracking-wider text-navy-300">
        Shop administration
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {links.map(([path, label, Icon, exact]) => (
          <NavLink
            key={path}
            to={path}
            end={!!exact}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                isActive
                  ? 'bg-white text-navy-800'
                  : 'text-navy-50 hover:bg-navy-700'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-navy-700 p-4">
        <p className="truncate text-sm font-semibold text-white">
          {student?.email}
        </p>
        <p className="mb-3 text-xs text-navy-200">
          Administrator
        </p>
        <button
          onClick={leave}
          className="btn w-full bg-navy-700 text-white hover:bg-navy-600"
        >
          <LogOut size={16} />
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
          {nav}
        </aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="absolute inset-0 bg-navy-900/60"
              onClick={() => setOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 w-72 max-w-[85%]">
              {nav}
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center gap-3 border-b bg-white px-4 py-3 lg:hidden">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu />
            </button>
            <Logo />
            <span className="ml-auto text-xs font-semibold text-navy-600">
              <Printer size={14} className="inline" /> Admin
            </span>
          </header>

          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
