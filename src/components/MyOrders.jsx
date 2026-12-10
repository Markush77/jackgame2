import { useCallback, useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import { money, fmtDate, STATUS, PAY_STATUS, PAYMENT, deliveryText, canPayOnline } from '../lib/format'
import Modal from './Modal'

export default function MyOrders() {
  const { ui, setUi, user } = useStore()
  const [orders, setOrders] = useState(null)
  const load = useCallback(async () => {
    if (!user) return
    const { data } = await supabase.from('orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
    setOrders(data || [])
  }, [user])
  useEffect(() => {
    if (!ui.orders || !user) return
    load()
    const ch = supabase.channel('my-orders-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `user_id=eq.${user.id}` }, load)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [ui.orders, user, load])

  return (
    <Modal open={ui.orders} onClose={() => setUi((u) => ({ ...u, orders: false }))} title="Mis Pedidos">
      <div className="space-y-3 p-5">
        {orders === null && <p className="text-muted">Cargando…</p>}
        {orders?.length === 0 && <p className="py-10 text-center text-muted">Todavía no hiciste pedidos.</p>}
        {orders?.map((o) => (
          <div key={o.id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><p className="font-bold text-white">Orden #{o.order_number}</p><p className="text-xs text-muted">{fmtDate(o.created_at)}</p></div>
              <div className="flex flex-wrap gap-1.5">
                <span className={`rounded-full border px-3 py-1 text-xs font-bold ${PAY_STATUS[o.payment_status].cls}`}>{PAY_STATUS[o.payment_status].label}</span>
                <span className={`rounded-full border px-3 py-1 text-xs font-bold ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span>
              </div>
            </div>
            <ul className="mt-3 space-y-1 text-sm">
              {o.items.map((i, k) => <li key={k} className="flex justify-between gap-2"><span>{i.qty} × {i.name}{i.variant && <span className="text-muted"> ({i.variant})</span>}</span><span>{money(i.unit_price * i.qty)}</span></li>)}
            </ul>
            <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-line pt-2 text-sm">
              <span className="text-muted">{deliveryText(o)} · {PAYMENT[o.payment_method]}</span>
              <span className="font-bold text-white">{money(o.total)}</span>
            </div>
            <Link to={`/pedido/${o.id}`} onClick={() => setUi((u) => ({ ...u, orders: false }))} className={`mt-3 w-full text-sm ${canPayOnline(o) ? 'btn-primary' : 'btn-ghost'}`}>
              {canPayOnline(o) ? `🔒 Completar pago (${money(o.total)})` : 'Ver detalle'}
            </Link>
          </div>
        ))}
      </div>
    </Modal>
  )
}
