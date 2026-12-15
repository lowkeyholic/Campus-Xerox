import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'

export default function OfflineBanner() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  if (online) return null
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-slate-800 px-4 py-2 text-xs text-white">
      <WifiOff size={14} aria-hidden="true" />
      You are offline. Only the app screens load; features that need a server are unavailable.
    </div>
  )
}
