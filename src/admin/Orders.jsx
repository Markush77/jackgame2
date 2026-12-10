import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { money, fmtDate, STATUS, DELIVERY, PAYMENT } from '../lib/format'
import { useAllOrders } from './useOrders'
import { Icon } from '../components/Icons'

export default function Orders() {
  const { toast, loadProducts } = useStore()
  const { orders, reload } = useAllOrders()
  const [filter, setFilter] = useState('active')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)

  const change = async (o, status) => {
    if (status === o.status) return
    if (status === 'cancelled' && !confirm(`¿Cancelar el pedido #${o.order_number}? El stock se devolverá automáticamente.`)) return
    const { error } = await supabase.from('orders').update({ status }).eq('id', o.id)
    if (error) toast(error.message, 'err'); else { toast(`Pedido #${o.order_number}: ${STATUS[status].label}`); loadProducts() }
    reload()
  }
  if (!orders) return <p className="text-muted">Cargando pedidos…</p>
  const list = orders
    .filter((o) => filter === 'all' || (filter === 'active' ? !['delivered', 'cancelled'].includes(o.status) : o.status === filter))
    .filter((o) => !q || `${o.order_number} ${o.customer_name} ${o.customer_phone} ${o.customer_email}`.toLowerCase().includes(q.toLowerCase()))
  const phoneWa = (p) => { const d = p.replace(/\D/g, ''); return d.startsWith('598') ? d : '598' + d.replace(/^0/, '') }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por N°, nombre o teléfono" className="input !w-auto flex-1 !py-2" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input !w-auto !py-2">
          <option value="active">Activos</option><option value="all">Todos</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>
      {!list.length && <p className="card p-8 text-center text-muted">No hay pedidos para mostrar.</p>}
      <div className="space-y-3">
        {list.map((o) => (
          <div key={o.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => setOpen(open === o.id ? null : o.id)} className="flex-1 text-left">
                <p className="font-bold text-white">#{o.order_number} · {o.customer_name} <span className="font-normal text-muted">· {money(o.total)}</span></p>
                <p className="text-xs text-muted">{fmtDate(o.created_at)} · {o.items.reduce((a, i) => a + i.qty, 0)} ítems · {o.delivery_method === 'pickup' ? 'Retiro' : 'Envío'} · {PAYMENT[o.payment_method]}</p>
              </button>
              <select value={o.status} onChange={(e) => change(o, e.target.value)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${STATUS[o.status].cls} bg-panel`}>
                {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            {open === o.id && (
              <div className="mt-3 grid gap-4 border-t border-line pt-3 text-sm md:grid-cols-2">
                <ul className="space-y-1">
                  {o.items.map((i, k) => <li key={k} className="flex justify-between gap-2"><span>{i.qty} × {i.name}{i.variant && <span className="text-muted"> ({i.variant})</span>}</span><span>{money(i.unit_price * i.qty)}</span></li>)}
                  {o.discount > 0 && <li className="flex justify-between text-emerald-300"><span>Descuento</span><span>-{money(o.discount)}</span></li>}
                  <li className="flex justify-between border-t border-line pt-1 font-bold text-white"><span>Total</span><span>{money(o.total)}</span></li>
                </ul>
                <div className="space-y-1 text-muted">
                  <p>📞 {o.customer_phone} {o.customer_email && `· ✉️ ${o.customer_email}`}</p>
                  <p>🚚 {DELIVERY[o.delivery_method]}{o.address && ` — ${o.address}`}</p>
                  <p>💳 {PAYMENT[o.payment_method]}</p>
                  {o.notes && <p>📝 {o.notes}</p>}
                  <a href={`https://wa.me/${phoneWa(o.customer_phone)}?text=${encodeURIComponent(`¡Hola ${o.customer_name}! Te escribimos de Jack Game 2 por tu pedido #${o.order_number}.`)}`} target="_blank" rel="noreferrer" className="btn-wa mt-2 !py-2 text-xs"><Icon.WhatsApp className="h-4 w-4" /> Escribir al cliente</a>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
