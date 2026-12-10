import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import { money, DELIVERY, PAYMENT } from '../lib/format'
import { orderMessage, waLink } from '../lib/whatsapp'
import { Icon } from './Icons'

function Receipt({ order, onClose }) {
  const { settings } = useStore()
  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-5">
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-500/15 text-3xl">✅</div>
        <h3 className="mt-3 text-xl font-extrabold text-white">¡Pedido registrado!</h3>
        <p className="text-muted">Número de orden</p>
        <p className="grad-text text-4xl font-black">#{order.order_number}</p>
      </div>
      <div className="card mt-5 space-y-2 p-4 text-sm">
        {order.items.map((i, k) => (
          <div key={k} className="flex justify-between gap-3"><span>{i.qty} × {i.name}{i.variant && <span className="text-muted"> ({i.variant})</span>}</span><span className="shrink-0">{money(i.unit_price * i.qty)}</span></div>
        ))}
        {order.discount > 0 && <div className="flex justify-between text-emerald-300"><span>Ahorro por ofertas</span><span>-{money(order.discount)}</span></div>}
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-white"><span>Total</span><span>{money(order.total)}</span></div>
        <p className="pt-1 text-muted">🚚 {DELIVERY[order.delivery_method]}{order.address && ` — ${order.address}`}</p>
        <p className="text-muted">💳 {PAYMENT[order.payment_method]}</p>
      </div>
      {order.payment_method === 'transfer' && settings?.bank_info && (
        <div className="card mt-3 p-4 text-sm"><p className="label">Datos para transferencia</p><p className="whitespace-pre-line text-white">{settings.bank_info}</p></div>
      )}
      {order.payment_method === 'mercadopago' && (
        <div className="card mt-3 p-4 text-sm">
          {settings?.mercadopago_link
            ? <a href={settings.mercadopago_link} target="_blank" rel="noreferrer" className="btn-primary w-full">Pagar con Mercado Pago</a>
            : <p className="text-muted">Te enviaremos el link de pago por WhatsApp.</p>}
        </div>
      )}
      <a href={waLink(orderMessage(order))} target="_blank" rel="noreferrer" className="btn-wa mt-5 w-full py-3.5 text-base">
        <Icon.WhatsApp className="h-5 w-5" /> Confirmar y enviar pedido por WhatsApp
      </a>
      <p className="mt-2 text-center text-xs text-muted">Enviá el mensaje para que coordinemos la entrega y el pago.</p>
      <button onClick={onClose} className="btn-ghost mt-4 w-full">Seguir comprando</button>
    </div>
  )
}

function Checkout({ onBack, onDone }) {
  const { user, cartLines, totals, settings, signIn, clearCart, loadProducts } = useStore()
  const [f, setF] = useState({ name: '', email: '', phone: '', delivery: 'pickup', address: '', payment: 'cash', notes: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (user) setF((x) => ({ ...x, name: x.name || user.user_metadata?.full_name || '', email: x.email || user.email || '' }))
  }, [user])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!f.name.trim() || !f.phone.trim()) return setErr('Completá nombre y teléfono.')
    if (f.delivery === 'shipping' && !f.address.trim()) return setErr('Ingresá la dirección de envío.')
    setBusy(true)
    const items = cartLines.map((l) => ({ product_id: l.product_id, qty: l.qty, variant: l.variant }))
    const { data, error } = await supabase.rpc('jg_create_order', {
      p_items: items, p_customer_name: f.name, p_customer_email: f.email, p_customer_phone: f.phone,
      p_delivery_method: f.delivery, p_address: f.delivery === 'shipping' ? f.address : null,
      p_payment_method: f.payment, p_notes: f.notes,
    })
    setBusy(false)
    if (error) { setErr(error.message); loadProducts(); return }
    const row = data[0]
    const order = {
      order_number: row.order_number, total: Number(row.total), customer_name: f.name, customer_phone: f.phone,
      customer_email: f.email, delivery_method: f.delivery, address: f.delivery === 'shipping' ? f.address : null,
      payment_method: f.payment, notes: f.notes, discount: totals.savings,
      items: cartLines.map((l) => ({ name: l.product.name, variant: l.variant, qty: l.qty, unit_price: l.final })),
    }
    clearCart(); loadProducts(); onDone(order)
  }

  const Opt = ({ name, value, label, sub }) => (
    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${f[name] === value ? 'border-accent bg-accent/10' : 'border-line hover:border-accent/40'}`}>
      <input type="radio" className="mt-1 accent-[rgb(var(--accent))]" checked={f[name] === value} onChange={() => setF({ ...f, [name]: value })} />
      <span><span className="block font-semibold text-white">{label}</span>{sub && <span className="text-xs text-muted">{sub}</span>}</span>
    </label>
  )

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        <button type="button" onClick={onBack} className="flex items-center gap-1 text-sm text-muted hover:text-white"><Icon.Left className="h-4 w-4" /> Volver al carrito</button>
        {!user && (
          <div className="card flex items-center gap-3 p-3 text-sm">
            <p className="flex-1 text-muted">Ingresá con Google para autocompletar tus datos y seguir tu pedido en <b className="text-white">Mis Pedidos</b>. O seguí como invitado.</p>
            <button type="button" onClick={signIn} className="btn-ghost shrink-0 !px-3 !py-2 text-xs"><Icon.Google className="h-4 w-4" /> Google</button>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Nombre y apellido *</label><input className="input" value={f.name} onChange={set('name')} required autoComplete="name" /></div>
          <div><label className="label">Teléfono / WhatsApp *</label><input className="input" value={f.phone} onChange={set('phone')} required inputMode="tel" placeholder="09X XXX XXX" autoComplete="tel" /></div>
          <div className="sm:col-span-2"><label className="label">Email</label><input className="input" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></div>
        </div>
        <div>
          <p className="label">Entrega</p>
          <div className="grid gap-2">
            <Opt name="delivery" value="pickup" label="Retiro en el local" sub="Bulevar Artigas 428, Paso de los Toros" />
            <Opt name="delivery" value="shipping" label="Envío a domicilio" sub="Paso de los Toros / Interior del país (costo a coordinar)" />
          </div>
          {f.delivery === 'shipping' && <input className="input mt-2" placeholder="Dirección, ciudad y departamento" value={f.address} onChange={set('address')} required />}
        </div>
        <div>
          <p className="label">Método de pago</p>
          <div className="grid gap-2">
            <Opt name="payment" value="cash" label="Efectivo en el local" />
            <Opt name="payment" value="transfer" label="Transferencia bancaria" />
            <Opt name="payment" value="mercadopago" label="Link de pago / Mercado Pago" />
          </div>
          {f.payment === 'transfer' && (
            <div className="mt-2 rounded-xl border border-line bg-base/60 p-3 text-sm">
              <p className="label">Datos bancarios</p>
              <p className="whitespace-pre-line text-white">{settings?.bank_info || 'Te enviaremos los datos por WhatsApp al confirmar.'}</p>
            </div>
          )}
        </div>
        <div><label className="label">Notas (opcional)</label><textarea className="input min-h-[70px]" value={f.notes} onChange={set('notes')} placeholder="Horario de preferencia, aclaraciones…" /></div>
        {err && <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}
      </div>
      <div className="border-t border-line p-5">
        <div className="mb-3 flex justify-between text-lg font-bold text-white"><span>Total</span><span>{money(totals.total)}</span></div>
        <button disabled={busy || !cartLines.length} className="btn-primary w-full py-3.5 text-base">{busy ? 'Procesando…' : 'Confirmar pedido'}</button>
      </div>
    </form>
  )
}

export default function CartDrawer() {
  const { ui, setUi, cartLines, totals, setQty, removeItem } = useStore()
  const [step, setStep] = useState('cart')
  const [order, setOrder] = useState(null)
  const open = ui.cart
  const close = () => { setUi((u) => ({ ...u, cart: false })); setTimeout(() => { if (step === 'done') { setStep('cart'); setOrder(null) } }, 300) }
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open])

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`}>
      <div onClick={close} className={`absolute inset-0 bg-black/60 transition ${open ? 'opacity-100' : 'opacity-0'}`} />
      <aside className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line bg-panel shadow-2xl transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="text-lg font-bold text-white">{step === 'cart' ? `Tu carrito (${totals.count})` : step === 'checkout' ? 'Finalizar compra' : 'Comprobante'}</h3>
          <button onClick={close} className="rounded-full p-2 hover:bg-white/10" aria-label="Cerrar"><Icon.X /></button>
        </div>
        {step === 'done' && order ? <Receipt order={order} onClose={() => { setStep('cart'); setOrder(null); close() }} />
          : step === 'checkout' ? <Checkout onBack={() => setStep('cart')} onDone={(o) => { setOrder(o); setStep('done') }} />
          : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {!cartLines.length && <div className="py-16 text-center text-muted"><Icon.Cart className="mx-auto mb-3 h-10 w-10" />Tu carrito está vacío</div>}
                {cartLines.map((l) => {
                  const others = cartLines.filter((o) => o.product_id === l.product_id && o !== l).reduce((a, o) => a + o.qty, 0)
                  const max = l.product.stock - others
                  return (
                    <div key={l.product_id + (l.variant || '')} className="card flex gap-3 p-3">
                      <img src={l.product.images?.[0]} alt="" className="h-20 w-20 rounded-lg object-cover" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="line-clamp-2 text-sm font-semibold text-white">{l.product.name}</p>
                        {l.variant && <p className="text-xs text-accent2">{l.variant}</p>}
                        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                          <div className="flex items-center rounded-lg border border-line">
                            <button onClick={() => (l.qty <= 1 ? removeItem(l.product_id, l.variant) : setQty(l.product_id, l.variant, l.qty - 1))} className="p-1.5" aria-label="Menos"><Icon.Minus className="h-3.5 w-3.5" /></button>
                            <span className="w-7 text-center text-sm font-bold">{l.qty}</span>
                            <button onClick={() => setQty(l.product_id, l.variant, l.qty + 1)} disabled={l.qty >= max} className="p-1.5 disabled:opacity-30" aria-label="Más"><Icon.Plus className="h-3.5 w-3.5" /></button>
                          </div>
                          <div className="text-right">
                            {l.onOffer && <p className="price-strike text-xs text-muted">{money(l.base * l.qty)}</p>}
                            <p className="font-bold text-white">{money(l.lineTotal)}</p>
                          </div>
                        </div>
                        {l.qty > l.product.stock && <p className="mt-1 text-xs text-red-300">Stock actual: {l.product.stock}. Ajustá la cantidad.</p>}
                      </div>
                      <button onClick={() => removeItem(l.product_id, l.variant)} className="self-start p-1 text-muted hover:text-red-400" aria-label="Eliminar"><Icon.Trash className="h-4 w-4" /></button>
                    </div>
                  )
                })}
              </div>
              {cartLines.length > 0 && (
                <div className="space-y-1.5 border-t border-line p-5 text-sm">
                  <div className="flex justify-between text-muted"><span>Subtotal</span><span>{money(totals.subtotal)}</span></div>
                  {totals.savings > 0 && <div className="flex justify-between font-semibold text-emerald-300"><span>Ahorro por ofertas</span><span>-{money(totals.savings)}</span></div>}
                  <div className="flex justify-between pt-1 text-xl font-extrabold text-white"><span>Total</span><span>{money(totals.total)}</span></div>
                  <button onClick={() => setStep('checkout')} disabled={cartLines.some((l) => l.qty > l.product.stock || l.product.stock === 0)} className="btn-primary mt-3 w-full py-3.5 text-base">Continuar compra</button>
                </div>
              )}
            </>
          )}
      </aside>
    </div>
  )
}
