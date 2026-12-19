import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { money } from '../lib/format'
import { useAllOrders } from './useOrders'

const ymd = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'America/Montevideo' })

export default function Dashboard() {
  const { version } = useStore()
  const [low, setLow] = useState([])
  const [lowTotal, setLowTotal] = useState(0)
  useEffect(() => {
    supabase.from('products').select('id, name, stock', { count: 'exact' }).eq('active', true).lte('stock', 3).order('stock').order('name').limit(30)
      .then(({ data, count }) => { setLow(data || []); setLowTotal(count || 0) })
  }, [version])
  const { orders } = useAllOrders()
  const m = useMemo(() => {
    if (!orders) return null
    const valid = orders.filter((o) => o.status !== 'cancelled' && o.payment_status !== 'pending')
    const today = ymd(new Date())
    const month = today.slice(0, 7)
    const tOrders = valid.filter((o) => ymd(o.created_at) === today)
    const mOrders = valid.filter((o) => ymd(o.created_at).startsWith(month))
    const sum = (l) => l.reduce((a, o) => a + Number(o.total), 0)
    return {
      total: sum(valid.filter((o) => o.payment_status === 'paid')), totalAll: sum(valid),
      today: tOrders.length, todaySum: sum(tOrders), month: mOrders.length, monthSum: sum(mOrders),
      pending: orders.filter((o) => o.status === 'confirmed' || (o.status === 'pending' && o.payment_status !== 'pending')).length,
    }
  }, [orders])
  if (!m) return <p className="text-muted">Cargando métricas…</p>
  const Stat = ({ t, v, s }) => <div className="card p-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted">{t}</p><p className="mt-1 text-2xl font-extrabold text-white">{v}</p>{s && <p className="text-sm text-muted">{s}</p>}</div>
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat t="Ventas totales" v={money(m.totalAll)} s={`Cobrado online: ${money(m.total)}`} />
        <Stat t="Pedidos de hoy" v={m.today} s={money(m.todaySum)} />
        <Stat t="Pedidos del mes" v={m.month} s={money(m.monthSum)} />
        <Stat t="Para preparar" v={m.pending} s="Pagados o reservados" />
      </div>
      <div className="card p-5">
        <h3 className="mb-3 font-bold text-white">Productos con stock bajo (≤ 3)</h3>
        {low.length ? (
          <ul className="divide-y divide-line text-sm">
            {low.map((p) => <li key={p.id} className="flex justify-between py-2"><span>{p.name}</span><span className={`font-bold ${p.stock === 0 ? 'text-red-400' : 'text-amber-300'}`}>{p.stock === 0 ? 'Sin stock' : `${p.stock} u.`}</span></li>)}
          </ul>
        ) : <p className="text-sm text-muted">Todo en orden 👌</p>}
        {lowTotal > low.length && <p className="mt-2 text-xs text-muted">Y {lowTotal - low.length} más. Para verlos todos: pestaña Productos → "Stock bajo" / "Sin stock".</p>}
      </div>
      <StorageMeter />
    </div>
  )
}

// Espacio de fotos: el plan gratis incluye 1 GB. Avisa antes de llegar al límite.
const LIMIT = 1024 ** 3
function StorageMeter() {
  const [u, setU] = useState(null)
  useEffect(() => { supabase.rpc('jg_storage_usage').then(({ data }) => setU(data || [])) }, [])
  if (!u) return null
  const bytes = u.reduce((a, r) => a + Number(r.bytes), 0)
  const files = u.reduce((a, r) => a + Number(r.files), 0)
  const pct = Math.min(100, (bytes / LIMIT) * 100)
  const mb = (b) => b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(2)} GB` : `${(b / 1024 ** 2).toFixed(1)} MB`
  const left = Math.max(0, Math.floor((LIMIT - bytes) / (80 * 1024)))
  const color = pct >= 85 ? 'bg-red-500' : pct >= 60 ? 'bg-amber-400' : 'bg-emerald-400'
  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-bold text-white">Espacio de fotos</h3>
        <span className="text-sm text-muted">{mb(bytes)} de 1 GB · {pct < 1 ? pct.toFixed(1) : Math.round(pct)}%</span>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Espacio de fotos usado">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(pct, 0.5)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">{files} archivos subidos. Entran aprox. {left.toLocaleString('es-UY')} fotos más.{pct >= 85 && ' ⚠️ Queda poco espacio: avisale a quien mantiene la web.'}</p>
    </div>
  )
}
