import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { money, fmtDate, STATUS, PAY_STATUS, PAYMENT, deliveryText } from '../lib/format'
import { useAllOrders } from './useOrders'
import { Icon } from '../components/Icons'
import { exportOrdersCSV, printReceipt, printLabel } from './orderTools'

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Montevideo' })
const monthStart = () => today().slice(0, 8) + '01'

export default function Orders() {
  const { toast, loadProducts, settings } = useStore()
  const [exp, setExp] = useState(null)
  const [busyExp, setBusyExp] = useState(false)
  const doExport = async () => {
    if (!exp.from || !exp.to || exp.from > exp.to) return toast('Revisá las fechas', 'err')
    setBusyExp(true)
    // Rango en hora de Uruguay (UTC-3)
    const { data, error } = await supabase.from('orders').select('*')
      .gte('created_at', `${exp.from}T00:00:00-03:00`).lte('created_at', `${exp.to}T23:59:59.999-03:00`)
      .order('created_at', { ascending: true }).limit(10000)
    setBusyExp(false)
    if (error) return toast(error.message, 'err')
    if (!data.length) return toast('No hay pedidos en esas fechas', 'err')
    exportOrdersCSV(data, exp.from, exp.to)
    toast(`Exportados ${data.length} pedidos`)
  }
  const { orders, reload } = useAllOrders()
  const [filter, setFilter] = useState('active')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)

  const change = async (o, status) => {
    if (status === o.status) return
    if (status === 'cancelled' && !confirm(`¿Cancelar el pedido #${o.order_number}? El stock se devolverá automáticamente.${o.payment_status === 'paid' ? '\n\n⚠️ Este pedido YA ESTÁ PAGADO: recordá hacer la devolución del dinero desde tu cuenta de Mercado Pago.' : ''}`)) return
    const { error } = await supabase.from('orders').update({ status }).eq('id', o.id)
    if (error) toast(error.message, 'err'); else { toast(`Pedido #${o.order_number}: ${STATUS[status].label}`); loadProducts() }
    reload()
  }
  if (!orders) return <p className="text-muted">Cargando pedidos…</p>
  const list = orders
    .filter((o) => filter === 'all' || (filter === 'active' ? !['delivered', 'cancelled'].includes(o.status) && o.payment_status !== 'pending'
      : filter === 'paid' ? o.payment_status === 'paid' : filter === 'awaiting' ? o.payment_status === 'pending' && o.status !== 'cancelled' : o.status === filter))
    .filter((o) => !q || `${o.order_number} ${o.customer_name} ${o.customer_phone} ${o.customer_email}`.toLowerCase().includes(q.toLowerCase()))
  const phoneWa = (p) => { const d = p.replace(/\D/g, ''); return d.startsWith('598') ? d : '598' + d.replace(/^0/, '') }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por N°, nombre o teléfono" className="input !w-auto flex-1 !py-2" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input !w-auto !py-2">
          <option value="active">Activos</option><option value="paid">Pagados online</option><option value="awaiting">Esperando pago</option><option value="all">Todos</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <button onClick={() => setExp(exp ? null : { from: monthStart(), to: today() })} className="btn-ghost !py-2 text-sm">Exportar a Excel</button>
      </div>
      {exp && (
        <div className="card mb-4 flex flex-wrap items-end gap-3 p-4 text-sm">
          <div><label htmlFor="exp-from" className="label">Desde</label><input id="exp-from" type="date" className="input !py-2" value={exp.from} onChange={(e) => setExp({ ...exp, from: e.target.value })} /></div>
          <div><label htmlFor="exp-to" className="label">Hasta</label><input id="exp-to" type="date" className="input !py-2" value={exp.to} onChange={(e) => setExp({ ...exp, to: e.target.value })} /></div>
          <button onClick={doExport} disabled={busyExp} className="btn-primary !py-2">{busyExp ? 'Generando…' : 'Descargar planilla'}</button>
          <p className="basis-full text-xs text-muted">Incluye todos los pedidos del período (también los cancelados, marcados como tales). Se abre con Excel o Google Sheets. Contiene datos de clientes: guardala en un lugar seguro.</p>
        </div>
      )}
      {!list.length && <p className="card p-8 text-center text-muted">No hay pedidos para mostrar.</p>}
      <div className="space-y-3">
        {list.map((o) => (
          <div key={o.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => setOpen(open === o.id ? null : o.id)} className="min-w-0 flex-1 basis-64 text-left">
                <p className="font-bold text-white">#{o.order_number} · {o.customer_name} <span className="font-normal text-muted">· {money(o.total)}</span></p>
                <p className="text-xs text-muted">{fmtDate(o.created_at)} · {((n) => `${n} ${n === 1 ? 'ítem' : 'ítems'}`)(o.items.reduce((a, i) => a + i.qty, 0))} · {o.delivery_method === 'pickup' ? 'Retiro' : 'Envío'} · {PAYMENT[o.payment_method]}</p>
                <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-bold ${PAY_STATUS[o.payment_status].cls}`}>{PAY_STATUS[o.payment_status].label}</span>
              </button>
              <select value={o.status} onChange={(e) => change(o, e.target.value)} aria-label={`Estado del pedido #${o.order_number}`} className={`w-full rounded-full border px-3 py-2 text-sm font-bold sm:w-auto sm:py-1.5 sm:text-xs ${STATUS[o.status].cls} bg-panel`}>
                {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            {open === o.id && (
              <div className="mt-3 grid gap-4 border-t border-line pt-3 text-sm md:grid-cols-2">
                <ul className="space-y-1">
                  {o.items.map((i, k) => <li key={k} className="flex justify-between gap-2"><span>{i.qty} × {i.name}{i.variant && <span className="text-muted"> ({i.variant})</span>}</span><span>{money(i.unit_price * i.qty)}</span></li>)}
                  {o.discount > 0 && <li className="flex justify-between text-emerald-300"><span>Descuento</span><span>-{money(o.discount)}</span></li>}
                  {Number(o.shipping_cost) > 0 && <li className="flex justify-between text-muted"><span>Envío</span><span>{money(o.shipping_cost)}</span></li>}
                  <li className="flex justify-between border-t border-line pt-1 font-bold text-white"><span>Total</span><span>{money(o.total)}</span></li>
                </ul>
                <div className="space-y-1 text-muted">
                  <p>📞 {o.customer_phone} {o.customer_email && `· ✉️ ${o.customer_email}`}</p>
                  <p>🚚 {deliveryText(o)}{o.address && ` — ${o.address}`}</p>
                  <p>💳 {PAYMENT[o.payment_method]} · {PAY_STATUS[o.payment_status].label}{o.mp_payment_id && <span className="text-xs"> (MP #{o.mp_payment_id})</span>}</p>
                  {o.notes && <p className="whitespace-pre-line">📝 {o.notes}</p>}
                  {o.hold_until && o.payment_status === 'unpaid' && !['delivered', 'cancelled'].includes(o.status) && <p className="text-amber-300">⏳ La reserva vence el {fmtDate(o.hold_until)}</p>}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button onClick={() => printReceipt(o, settings)} className="btn-ghost !py-2 text-xs">🖨️ Imprimir comprobante</button>
                    {o.delivery_method === 'shipping' && <button onClick={() => printLabel(o, settings)} className="btn-ghost !py-2 text-xs">🏷️ Imprimir etiqueta</button>}
                  </div>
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
