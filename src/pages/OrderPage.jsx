import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { money, fmtDate, STATUS, PAY_STATUS, PAYMENT, deliveryText, canPayOnline } from '../lib/format'
import { startPayment } from '../lib/payments'
import { orderMessage, waLink } from '../lib/whatsapp'
import { Icon } from '../components/Icons'
import CardPayment, { MP_PUBLIC_KEY } from '../components/CardPayment'

export default function OrderPage() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const [o, setO] = useState(undefined)
  const [paying, setPaying] = useState(false)
  const [err, setErr] = useState(sp.get('error') || '')
  const mpStatus = sp.get('status') || sp.get('collection_status')

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('jg_get_order', { p_id: id })
    setO(data?.[0] || null)
    return data?.[0]
  }, [id])

  // Mientras se confirma el pago (webhook de Mercado Pago) consultamos cada 3 s
  useEffect(() => {
    let n = 0, t
    const tick = async () => {
      const r = await load()
      if (r && r.payment_status === 'pending' && r.status !== 'cancelled' && n++ < 40) t = setTimeout(tick, 3000)
    }
    tick()
    return () => clearTimeout(t)
  }, [load])

  const pay = async () => {
    setErr(''); setPaying(true)
    try { await startPayment(id) } catch (e) { setErr(e.message); setPaying(false) }
  }

  const onCard = useCallback((r) => { if (r === 'approved') load() }, [load])

  if (o === undefined) return <main className="mx-auto max-w-xl px-4 py-20 text-center text-muted">Cargando pedido…</main>
  if (!o) return <main className="mx-auto max-w-xl px-4 py-20 text-center"><p className="text-muted">No encontramos este pedido.</p><Link to="/" className="btn-ghost mt-4">Volver a la tienda</Link></main>

  const paid = o.payment_status === 'paid'
  const waiting = o.payment_method === 'mercadopago' && o.payment_status === 'pending' && mpStatus === 'approved'
  const head = paid
    ? { icon: '🎉', title: '¡Pago aprobado!', text: o.delivery_method === 'pickup' ? 'Tu pedido está confirmado. Te avisamos cuando esté listo para retirar.' : 'Tu pedido está confirmado. Te avisamos cuando lo despachemos.' }
    : waiting ? { icon: '⏳', title: 'Confirmando tu pago…', text: 'Mercado Pago nos está avisando. Esto tarda unos segundos.' }
    : o.status === 'cancelled' ? { icon: '❌', title: 'Pedido cancelado', text: o.payment_status === 'expired' ? 'Venció el plazo para pagar y liberamos los productos. Podés hacer un nuevo pedido.' : 'Este pedido fue cancelado.' }
    : o.payment_method === 'cash' ? { icon: '✅', title: '¡Pedido reservado!', text: 'Pagalo en efectivo al retirarlo en Bulevar Artigas 428.' }
    : o.payment_status === 'rejected' || mpStatus === 'rejected' || mpStatus === 'failure' ? { icon: '⚠️', title: 'El pago no se completó', text: 'Podés intentarlo de nuevo con otra tarjeta. Tus productos siguen reservados por unos minutos.' }
    : { icon: '🛒', title: 'Falta completar el pago', text: 'Tus productos están reservados por 40 minutos. Completá el pago para confirmar el pedido.' }

  return (
    <main id="contenido" className="mx-auto max-w-xl px-4 py-10">
      <div className="card p-6 text-center">
        <div className="text-5xl">{head.icon}</div>
        <h1 className="mt-3 text-2xl font-extrabold text-white">{head.title}</h1>
        <p className="mt-1 text-muted">{head.text}</p>
        <p className="mt-4 text-sm text-muted">Pedido</p>
        <p className="grad-text text-4xl font-black">#{o.order_number}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${PAY_STATUS[o.payment_status].cls}`}>{PAY_STATUS[o.payment_status].label}</span>
          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span>
        </div>
        {canPayOnline(o) && !waiting && (MP_PUBLIC_KEY ? (
          <>
            <p className="mt-5 text-sm font-semibold text-white">Pagá {money(o.total)} con tarjeta de crédito, débito o prepaga</p>
            <CardPayment order={o} onResult={onCard} />
            <button onClick={pay} disabled={paying} className="btn-ghost mt-4 w-full text-sm">{paying ? 'Abriendo Mercado Pago…' : 'O pagar con mi cuenta de Mercado Pago'}</button>
          </>
        ) : (
          <button onClick={pay} disabled={paying} className="btn-primary mt-5 w-full py-3.5 text-base">{paying ? 'Abriendo Mercado Pago…' : <>🔒 Pagar {money(o.total)}</>}</button>
        ))}
        {err && <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}
      </div>

      <div className="card mt-4 space-y-2 p-5 text-sm">
        <p className="text-xs text-muted">{fmtDate(o.created_at)} · {o.customer_name}</p>
        {o.items.map((i, k) => (
          <div key={k} className="flex items-center gap-3">
            {i.image && <img src={i.image} alt="" className="h-12 w-12 rounded-lg object-cover" />}
            <span className="flex-1">{i.qty} × {i.name}{i.variant && <span className="text-muted"> ({i.variant})</span>}</span>
            <span>{money(i.unit_price * i.qty)}</span>
          </div>
        ))}
        <div className="space-y-1 border-t border-line pt-2">
          {o.discount > 0 && <div className="flex justify-between text-emerald-300"><span>Ahorro por ofertas</span><span>-{money(o.discount)}</span></div>}
          <div className="flex justify-between text-muted"><span>Envío</span><span>{o.delivery_method === 'pickup' ? 'Retiro gratis' : Number(o.shipping_cost) > 0 ? money(o.shipping_cost) : 'Gratis'}</span></div>
          <div className="flex justify-between text-base font-bold text-white"><span>Total</span><span>{money(o.total)}</span></div>
        </div>
        <p className="pt-1 text-muted">🚚 {deliveryText(o)}{o.address && ` — ${o.address}`}</p>
        <p className="text-muted">💳 {PAYMENT[o.payment_method]}</p>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <a href={waLink(`Hola! Consulta por mi pedido #${o.order_number}`)} target="_blank" rel="noreferrer" className="btn-ghost text-sm"><Icon.WhatsApp className="h-4 w-4 text-[#25D366]" /> ¿Dudas? Escribinos</a>
        <Link to="/" className="btn-ghost text-sm">Seguir comprando</Link>
      </div>
      <p className="mt-4 text-center text-xs text-muted">Guardá este link para ver el estado de tu pedido. Si ingresaste con Google, también lo ves en "Mis Pedidos".</p>
    </main>
  )
}
