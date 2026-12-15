// Labelled input/select with error + hint, wired for accessibility.
export default function FormField({ id, label, required, optional, error, hint, as = 'input', children, ...props }) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined
  const common = {
    id, name: id, 'aria-invalid': !!error, 'aria-describedby': describedBy,
    className: `input ${error ? 'input-error' : ''}`, ...props,
  }
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-navy-800">
        {label}
        {required && <span className="text-red-600" aria-hidden="true"> *</span>}
        {optional && <span className="font-normal text-slate-500"> (optional)</span>}
      </label>
      {as === 'select' ? <select {...common}>{children}</select> : <input {...common} />}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}
