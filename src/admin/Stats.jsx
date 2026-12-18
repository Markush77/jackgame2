import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { money } from '../lib/format'

const TZ = 'America/Montevideo'
const dayStr = (d) => d.toLocaleDateString('en-CA', { timeZone: TZ })
const SOURCES = { instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', google: 'Google', tiktok: 'TikTok', directo: 'Directo / sin dato', otro: 'Otros sitios' }
const DEVICES = { celular: 'Celular', computadora: 'Computadora', tablet: 'Tablet' }
const nf = (n) => Number(n || 0).toLocaleString('es-UY')

function Tile({ label, value, sub }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-white">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  )
}

// Lista ordenada con barra proporcional (un solo color: magnitud)
function RankList({ title, rows, empty }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className="card p-4">
      <p className="mb-3 font-bold text-white">{title}</p>
      {!rows.length && <p className="text-sm text-muted">{empty}</p>}
      <ul className="space-y-2.5">
        {rows.map((r) => (
          <li key={r.key} className="text-sm">
            <div className="flex justify-between gap-3"><span className="truncate">{r.label}</span><span className="shrink-0 font-semibold text-white">{nf(r.value)}{r.extra && <span className="ml-2 font-normal text-muted">{r.extra}</span>}</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-line/60"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} /></div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function DailyBars({ days }) {
  const [hover, setHover] = useState(null)
  const box = useRef(null)
  const [W, setW] = useState(720)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))))
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const H = 180, PAD_B = 22, PAD_T = 8
  const max = Math.max(1, ...days.map((d) => d.visits))
  const step = W / days.length
  const bw = Math.max(2, step - 2) // 2px de separación entre barras
  const y = (v) => H - PAD_B - (v / max) * (H - PAD_B - PAD_T)
  const ticks = days.length <= 10 && W > 420 ? days.map((_, i) => i) : [0, Math.floor(days.length / 2), days.length - 1]
  const label = (s) => new Date(s + 'T12:00:00').toLocaleDateString('es-UY', { day: 'numeric', month: 'short' })
  const h = hover != null ? days[hover] : null
  return (
    <div ref={box} className="relative">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" role="img" aria-label="Visitas por día" onMouseLeave={() => setHover(null)}>
        <line x1="0" x2={W} y1={H - PAD_B} y2={H - PAD_B} stroke="rgb(var(--line))" strokeWidth="1" />
        <text x="0" y={PAD_T + 4} fontSize="10" fill="rgb(var(--muted))">{nf(max)}</text>
        {days.map((d, i) => {
          const top = y(d.visits), hgt = H - PAD_B - top
          const r = Math.min(4, bw / 2, hgt)
          const x = i * step + 1
          return (
            <g key={d.day}>
              {d.visits > 0 && <path d={`M${x},${H - PAD_B} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${H - PAD_B} Z`}
                fill="rgb(var(--accent))" opacity={hover == null || hover === i ? 1 : 0.45} />}
              {/* zona de toque más grande que la barra */}
              <rect x={i * step} y="0" width={step} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
            </g>
          )
        })}
        {ticks.map((i) => <text key={i} x={i === 0 ? 0 : i === days.length - 1 ? W : i * step + step / 2} y={H - 6} fontSize="10" textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'} fill="rgb(var(--muted))">{label(days[i].day)}</text>)}
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-0 rounded-lg border border-line bg-panel px-3 py-2 text-xs shadow-xl"
          style={{ left: `clamp(0px, calc(${((hover + 0.5) / days.length) * 100}% - 70px), calc(100% - 140px))` }}>
          <p className="font-semibold text-white">{new Date(h.day + 'T12:00:00').toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <p className="text-muted">Visitas: <b className="text-white">{nf(h.visits)}</b></p>
          <p className="text-muted">Pedidos: <b className="text-white">{nf(h.orders)}</b></p>
        </div>
      )}
    </div>
  )
}

export default function Stats() {
  const { products, toast, fetchByIds } = useStore()
  const [range, setRange] = useState(30)
  const [stats, setStats] = useState(null)
  const [orders, setOrders] = useState([])

  useEffect(() => {
    let cancel = false
    const from = new Date(Date.now() - (range - 1) * 86400000)
    ;(async () => {
      const [s, o] = await Promise.all([
        supabase.from('jg_stats_daily').select('day, kind, key, count').gte('day', dayStr(from)).limit(20000),
        supabase.from('orders').select('created_at, status, total, items').gte('created_at', `${dayStr(from)}T00:00:00-03:00`).limit(10000),
      ])
      if (cancel) return
      if (s.error || o.error) return toast((s.error || o.error).message, 'err')
      setStats(s.data); setOrders(o.data.filter((x) => x.status !== 'cancelled'))
    })()
    return () => { cancel = true }
  }, [range, toast])

  // nombres de los más vistos (la tienda no tiene todos los productos en memoria)
  useEffect(() => {
    if (!stats) return
    const views = {}
    stats.filter((r) => r.kind === 'product_view').forEach((r) => { views[r.key] = (views[r.key] || 0) + r.count })
    const ids = Object.entries(views).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id]) => Number(id)).filter(Boolean)
    fetchByIds(ids)
  }, [stats, fetchByIds])

  const v = useMemo(() => {
    if (!stats) return null
    const sum = (kind) => stats.filter((r) => r.kind === kind).reduce((a, r) => a + r.count, 0)
    const by = (kind) => Object.entries(stats.filter((r) => r.kind === kind).reduce((m, r) => ({ ...m, [r.key]: (m[r.key] || 0) + r.count }), {}))
    const days = Array.from({ length: range }, (_, i) => {
      const day = dayStr(new Date(Date.now() - (range - 1 - i) * 86400000))
      return {
        day,
        visits: stats.filter((r) => r.kind === 'visit' && r.day === day).reduce((a, r) => a + r.count, 0),
        orders: orders.filter((o) => dayStr(new Date(o.created_at)) === day).length,
      }
    })
    const sold = {}
    orders.forEach((o) => (o.items || []).forEach((i) => { sold[i.product_id] = (sold[i.product_id] || 0) + i.qty }))
    const carts = Object.fromEntries(by('cart_add'))
    const orderName = {}
    orders.forEach((o) => (o.items || []).forEach((i) => { orderName[i.product_id] = i.name }))
    const name = (id) => products.find((p) => String(p.id) === String(id))?.name || orderName[id] || `Producto #${id} (borrado)`
    const top = by('product_view').sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([id, n]) => ({ key: id, label: name(id), value: n, extra: `${nf(carts[id] || 0)} al carrito · ${nf(sold[id] || 0)} ${sold[id] === 1 ? 'vendido' : 'vendidos'}` }))
    const visits = sum('visit')
    return {
      visits, views: sum('product_view'), carts: sum('cart_add'), orders: orders.length,
      revenue: orders.reduce((a, o) => a + Number(o.total), 0),
      conv: visits ? (orders.length / visits) * 100 : 0, days, top,
      sources: by('source').sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ key: k, label: SOURCES[k] || k, value: n })),
      devices: by('device').sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ key: k, label: DEVICES[k] || k, value: n, extra: visits ? `${Math.round((n / visits) * 100)}%` : '' })),
    }
  }, [stats, orders, products, range])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {[7, 30, 90].map((n) => <button key={n} onClick={() => setRange(n)} aria-pressed={range === n} className={`chip ${range === n ? 'chip-on' : ''}`}>Últimos {n} días</button>)}
      </div>
      {!v ? <p className="text-muted">Cargando…</p> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Tile label="Visitas" value={nf(v.visits)} />
            <Tile label="Productos vistos" value={nf(v.views)} />
            <Tile label="Agregados al carrito" value={nf(v.carts)} />
            <Tile label="Pedidos" value={nf(v.orders)} sub={money(v.revenue)} />
            <Tile label="Conversión" value={`${v.conv.toLocaleString('es-UY', { maximumFractionDigits: 1 })}%`} sub="pedidos cada 100 visitas" />
          </div>
          <div className="card p-4">
            <p className="font-bold text-white">Visitas por día</p>
            <p className="mb-2 text-xs text-muted">Pasá el mouse o tocá una barra para ver el detalle.</p>
            <DailyBars days={v.days} />
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer text-muted">Ver como tabla</summary>
              <table className="mt-2 w-full text-left text-xs">
                <thead><tr className="text-muted"><th className="py-1">Día</th><th>Visitas</th><th>Pedidos</th></tr></thead>
                <tbody>{[...v.days].reverse().map((d) => <tr key={d.day} className="border-t border-line/60"><td className="py-1">{new Date(d.day + 'T12:00:00').toLocaleDateString('es-UY')}</td><td>{nf(d.visits)}</td><td>{nf(d.orders)}</td></tr>)}</tbody>
              </table>
            </details>
          </div>
          <RankList title="Productos más vistos" rows={v.top} empty="Todavía no hay datos." />
          <div className="grid gap-4 md:grid-cols-2">
            <RankList title="De dónde llegan" rows={v.sources} empty="Todavía no hay datos." />
            <RankList title="Dispositivo" rows={v.devices} empty="Todavía no hay datos." />
          </div>
          <div className="card space-y-1 p-4 text-xs text-muted">
            <p>📊 Estadísticas anónimas: se cuentan visitas y productos vistos sin cookies ni datos personales. No se cuentan las visitas del equipo de la tienda ni de robots. Una "visita" es cada vez que alguien abre la tienda (recargar la página cuenta de nuevo).</p>
            <p>💡 Las visitas desde la app de WhatsApp suelen figurar como "Directo / sin dato". Para saber cuántos llegan desde tus redes, usá links como <b className="text-white">jackgame2.netlify.app/?utm_source=instagram</b> en la bio de Instagram (o <b className="text-white">?utm_source=whatsapp</b> en tus estados).</p>
          </div>
        </>
      )}
    </div>
  )
}
