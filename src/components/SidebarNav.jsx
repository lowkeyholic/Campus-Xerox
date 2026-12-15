import { NavLink } from 'react-router-dom'
import UpcomingBadge from './UpcomingBadge'
import { MAIN_NAV, FEATURE_NAV } from '../config/navigation'

function Item({ item, onNavigate }) {
  const Icon = item.icon
  const base = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium'
  if (item.status !== 'active') {
    return (
      <li>
        <span className={`${base} cursor-not-allowed text-navy-200`} aria-disabled="true">
          <Icon size={18} aria-hidden="true" />
          <span className="flex-1">{item.label}</span>
          <span className="rounded-full bg-navy-700 px-2 py-0.5 text-[11px] font-semibold text-navy-100">Soon</span>
        </span>
      </li>
    )
  }
  return (
    <li>
      <NavLink to={item.path} onClick={onNavigate}
        className={({ isActive }) => `${base} ${isActive ? 'bg-white text-navy-800' : 'text-navy-50 hover:bg-navy-700'}`}>
        <Icon size={18} aria-hidden="true" />{item.label}
      </NavLink>
    </li>
  )
}

export default function SidebarNav({ onNavigate }) {
  return (
    <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="space-y-1">{MAIN_NAV.map((i) => <Item key={i.key} item={i} onNavigate={onNavigate} />)}</ul>
      <p className="mb-2 mt-6 px-3 text-xs font-semibold text-navy-300">Print services</p>
      <ul className="space-y-1">{FEATURE_NAV.map((i) => <Item key={i.key} item={i} onNavigate={onNavigate} />)}</ul>
    </nav>
  )
}
