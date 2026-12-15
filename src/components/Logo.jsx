import { Printer } from 'lucide-react'
import { APP_NAME } from '../config/appConfig'

export default function Logo({ light = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${light ? 'bg-white text-navy-800' : 'bg-navy-800 text-white'}`}>
        <Printer size={20} aria-hidden="true" />
      </span>
      <span className={`text-lg font-bold ${light ? 'text-white' : 'text-navy-800'}`}>{APP_NAME}</span>
    </div>
  )
}
