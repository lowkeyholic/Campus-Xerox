import { GraduationCap, Mail, Phone, IdCard } from 'lucide-react'

export default function ProfileSummary({ student, detailed = false }) {
  const rows = [
    { icon: IdCard, label: 'USN', value: student.usn },
    { icon: GraduationCap, label: 'Department', value: student.department },
    { icon: GraduationCap, label: 'Semester', value: student.semester },
    { icon: Phone, label: 'Phone', value: `+91 ${student.phone}${detailed ? ' (not verified)' : ''}` },
    { icon: Mail, label: 'Email', value: student.email || 'Not provided' },
  ]
  return (
    <section className="card" aria-label="Profile summary">
      <h2 className="text-lg font-semibold">{detailed ? student.fullName : 'Your profile'}</h2>
      {detailed && <p className="text-sm text-slate-500">{student.studentId}</p>}
      <dl className="mt-3 space-y-3">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-start gap-3">
            <Icon size={16} className="mt-1 shrink-0 text-navy-500" aria-hidden="true" />
            <div className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="break-words text-sm font-medium">{value}</dd></div>
          </div>
        ))}
      </dl>
    </section>
  )
}
