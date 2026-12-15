import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, Clock3, Printer, PackageCheck, CheckCircle2, CalendarDays, IndianRupee, ArrowRight } from 'lucide-react'
import { getAllOrders } from '../../services/orderService'
import { formatCurrency } from '../../services/pricingService'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge'
import DemoNotice from '../../components/DemoNotice'

const dayKey = (value) => new Date(value).toLocaleDateString('en-CA')
export default function AdminDashboardPage() {
 const [orders,setOrders]=useState([])
 useEffect(()=>{getAllOrders().then(setOrders)},[])
 const today=dayKey(new Date())
 const todayOrders=orders.filter(o=>dayKey(o.createdAt)===today)
 const sum=(status)=>orders.filter(o=>o.status===status).length
 const cards=[
  ['Total orders',orders.length,ClipboardList],['Pending',sum('placed'),Clock3],['Printing',sum('printing'),Printer],['Ready for collection',sum('ready'),PackageCheck],['Completed',sum('completed'),CheckCircle2],["Today's orders",todayOrders.length,CalendarDays],
 ]
 const revenue=orders.filter(o=>o.status!=='cancelled'&&['paid','demo_paid'].includes(o.payment.status)).reduce((n,o)=>n+(o.pricing?.total||0),0)
 return <div className="space-y-6"><div><p className="text-sm font-semibold text-navy-600">SHOP OVERVIEW</p><h1 className="mt-1 text-2xl font-bold text-navy-900">Admin dashboard</h1><p className="mt-1 text-sm text-slate-600">Monitor orders and the print counter from one place.</p></div><DemoNotice>All figures use demonstration orders stored in this browser. Revenue is an indicative total of records marked paid or demo-paid; it is not verified accounting data.</DemoNotice><section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([label,value,Icon])=><div key={label} className="card flex items-center gap-4"><div className="rounded-xl bg-navy-50 p-3 text-navy-800"><Icon size={22}/></div><div><p className="text-sm text-slate-500">{label}</p><p className="text-2xl font-bold tabular-nums text-navy-900">{value}</p></div></div>)}<div className="card flex items-center gap-4"><div className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><IndianRupee size={22}/></div><div><p className="text-sm text-slate-500">Demo revenue summary</p><p className="text-2xl font-bold tabular-nums text-navy-900">{formatCurrency(revenue)}</p></div></div></section><section className="card space-y-4"><div className="flex items-center justify-between"><div><h2 className="font-bold text-navy-900">Latest orders</h2><p className="text-xs text-slate-500">Most recently placed orders</p></div><Link to="/admin/queue" className="text-sm font-semibold text-navy-700">Open queue <ArrowRight size={15} className="inline"/></Link></div>{orders.length===0?<p className="py-6 text-center text-sm text-slate-500">No orders yet. Student orders will appear here.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="pb-2">Order / token</th><th>Student</th><th>Status</th><th>Payment</th><th className="text-right">Total</th></tr></thead><tbody>{orders.slice(0,6).map(o=><tr key={o.id} className="border-t border-slate-100"><td className="py-3"><strong>{o.id}</strong><p className="text-xs text-slate-500">{o.token}</p></td><td>{o.student?.fullName}<p className="text-xs text-slate-500">{o.studentId}</p></td><td><OrderStatusBadge status={o.status}/></td><td><PaymentStatusBadge status={o.payment.status}/></td><td className="text-right font-semibold">{formatCurrency(o.pricing.total)}</td></tr>)}</tbody></table></div>}</section></div>
}
