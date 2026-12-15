export default function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center px-4 py-8 text-center">
      {Icon && <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-navy-600"><Icon size={24} aria-hidden="true" /></span>}
      <p className="font-semibold text-navy-800">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-slate-500">{children}</p>}
    </div>
  )
}
