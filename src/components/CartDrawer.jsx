import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import { money } from '../lib/format'
import { startPayment } from '../lib/payments'
import { orderMessage, waLink } from '../lib/whatsapp'
import { Icon } from './Icons'
import { thumb, fallback } from '../lib/img'
import { NoImage } from './CategoryIcons'
import PaymentLogos from './PaymentLogos'
import { MP_PUBLIC_KEY } from './CardPayment'

function Receipt({ order, onClose }) {
  const { settings } = useStore()
  const hold = Number(settings?.cash_hold_days) || 0
  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-5">
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-500/15 text-3xl">✅</div>
        <h3 className="mt-3 text-xl font-extrabold text-white">¡Pedido reservado!</h3>
        <p className="text-muted">Número de orden</p>
        <p className="grad-text text-4xl font-black">#{order.order_number}</p>
        <p className="mt-2 text-sm text-muted">Te esperamos en <b className="text-white">Bulevar Artigas 428</b> para retirarlo y pagarlo en efectivo.</p>
        {hold > 0 && <p className="mt-1 text-sm font-semibold text-amber-300">Te lo guardamos {hold} {hold === 1 ? 'día' : 'días'}. Si no podés venir, avisanos por WhatsApp.</p>}
      </div>
      <div className="card mt-5 space-y-2 p-4 text-sm">
        {order.items.map((i, k) => (
          <div key={k} className="flex justify-between gap-3"><span>{i.qty} × {i.name}{i.variant && <span className="text-muted"> ({i.variant})</span>}</span><span className="shrink-0">{money(i.unit_price * i.qty)}</span></div>
        ))}
        {order.discount > 0 && <div className="flex justify-between text-emerald-300"><span>Ahorro por ofertas</span><span>-{money(order.discount)}</span></div>}
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-white"><span>Total a pagar</span><span>{money(order.total)}</span></div>
      </div>
      <a href={waLink(orderMessage(order))} target="_blank" rel="noreferrer" className="btn-wa mt-5 w-full py-3">
        <Icon.WhatsApp className="h-5 w-5" /> Avisar por WhatsApp (opcional)
      </a>
      <button onClick={onClose} className="btn-ghost mt-3 w-full">Seguir comprando</button>
    </div>
  )
}

function Checkout({ onBack, onDone }) {
  const { user, cartLines, totals, settings, signIn, clearCart, loadProducts } = useStore()
  const [f, setF] = useState({ name: '', email: '', phone: '', delivery: 'pickup', zone: 'local', address: '', payment: 'mercadopago', notes: '', accept: false })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (user) setF((x) => ({ ...x, name: x.name || user.user_metadata?.full_name || '', email: x.email || user.email || '' }))
  }, [user])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const cashAllowed = settings?.cash_on_pickup !== false && f.delivery === 'pickup'
  useEffect(() => { if (!cashAllowed && f.payment === 'cash') setF((x) => ({ ...x, payment: 'mercadopago' })) }, [cashAllowed]) // eslint-disable-line
  const shipCost = f.delivery === 'shipping' ? Number(f.zone === 'local' ? settings?.shipping_local_cost : settings?.shipping_interior_cost) || 0 : 0
  const total = totals.total + shipCost
  const shipLabel = (z) => { const c = Number(z === 'local' ? settings?.shipping_local_cost : settings?.shipping_interior_cost) || 0; return c > 0 ? money(c) : 'Gratis' }

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!f.name.trim() || !f.phone.trim()) return setErr('Completá nombre y teléfono.')
    if (f.payment === 'mercadopago' && !f.email.trim()) return setErr('Ingresá tu email para recibir el comprobante de pago.')
    if (f.delivery === 'shipping' && !f.address.trim()) return setErr('Ingresá la dirección de envío.')
    if (!f.accept) return setErr('Para continuar tenés que aceptar los Términos y la Política de privacidad.')
    if (e.currentTarget.website?.value) return // bot: campo trampa completado
    setBusy(true)
    const items = cartLines.map((l) => ({ product_id: l.product_id, qty: l.qty, variant: l.variant }))
    const { data, error } = await supabase.rpc('jg_create_order', {
      p_items: items, p_customer_name: f.name, p_customer_email: f.email, p_customer_phone: f.phone,
      p_delivery_method: f.delivery, p_address: f.delivery === 'shipping' ? f.address : null,
      p_payment_method: f.payment, p_notes: f.notes, p_shipping_zone: f.delivery === 'shipping' ? f.zone : null,
      p_accept_terms: true,
    })
    if (error) { setBusy(false); setErr(error.message); loadProducts(); return }
    const row = data[0]
    clearCart(); loadProducts()
    if (f.payment === 'mercadopago') {
      // Con la clave pública: se paga con tarjeta en la página del pedido, sin cuenta de Mercado Pago
      if (MP_PUBLIC_KEY) { window.location.href = `/pedido/${row.id}`; return }
      try { await startPayment(row.id) } // redirige a Mercado Pago
      catch (e2) { window.location.href = `/pedido/${row.id}?error=${encodeURIComponent(e2.message)}` }
      return
    }
    setBusy(false)
    onDone({
      order_number: row.order_number, total: Number(row.total), customer_name: f.name, customer_phone: f.phone,
      delivery_method: f.delivery, payment_method: f.payment, payment_status: 'unpaid', notes: f.notes, discount: totals.savings,
      items: cartLines.map((l) => ({ name: l.product.name, variant: l.variant, qty: l.qty, unit_price: l.final })),
    })
  }

  const opt = (name, value, label, sub, right) => (
    <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${f[name] === value ? 'border-accent bg-accent/10' : 'border-line hover:border-accent/40'}`}>
      <input type="radio" className="mt-1 accent-[rgb(var(--accent))]" checked={f[name] === value} onChange={() => setF({ ...f, [name]: value })} />
      <span className="flex-1"><span className="block font-semibold text-white">{label}</span>{sub && <span className="text-xs text-muted">{sub}</span>}</span>
      {right && <span className="font-semibold text-white">{right}</span>}
    </label>
  )

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        <button type="button" onClick={onBack} className="flex items-center gap-1 text-sm text-muted hover:text-white"><Icon.Left className="h-4 w-4" /> Volver al carrito</button>
        {!user && (
          <div className="card flex items-center gap-3 p-3 text-sm">
            <p className="flex-1 text-muted">Ingresá con Google para autocompletar tus datos y seguir tu compra en <b className="text-white">Mis Pedidos</b>. O seguí como invitado.</p>
            <button type="button" onClick={signIn} className="btn-ghost shrink-0 !px-3 !py-2 text-xs"><Icon.Google className="h-4 w-4" /> Google</button>
          </div>
        )}
        <div>
          <p className="mb-2 text-sm font-bold text-white">1 · Tus datos</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label htmlFor="co-name" className="label">Nombre y apellido *</label><input id="co-name" className="input" value={f.name} onChange={set('name')} required autoComplete="name" /></div>
            <div><label htmlFor="co-phone" className="label">Celular *</label><input id="co-phone" className="input" value={f.phone} onChange={set('phone')} required inputMode="tel" placeholder="09X XXX XXX" autoComplete="tel" /></div>
            <div className="sm:col-span-2"><label htmlFor="co-email" className="label">Email {f.payment === 'mercadopago' && '*'}</label><input id="co-email" className="input" type="email" value={f.email} onChange={set('email')} required={f.payment === 'mercadopago'} autoComplete="email" /></div>
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-bold text-white">2 · Entrega</p>
          <div className="grid gap-2">
            {opt('delivery', 'pickup', 'Retiro en el local', 'Bulevar Artigas 428, Paso de los Toros', 'Gratis')}
            {opt('delivery', 'shipping', 'Envío a domicilio', 'Paso de los Toros o interior del país')}
          </div>
          {f.delivery === 'shipping' && (
            <div className="mt-2 space-y-2 rounded-xl border border-line p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                {opt('zone', 'local', 'Paso de los Toros', null, shipLabel('local'))}
                {opt('zone', 'interior', 'Interior del país', 'Agencia / DAC', shipLabel('interior'))}
              </div>
              <input className="input" aria-label="Dirección de envío" placeholder="Dirección, ciudad y departamento" value={f.address} onChange={set('address')} required />
            </div>
          )}
        </div>
        <div>
          <p className="mb-2 text-sm font-bold text-white">3 · Pago</p>
          <div className="grid gap-2">
            {opt('payment', 'mercadopago', 'Pagar online ahora', 'Tarjetas de crédito y débito, o dinero en Mercado Pago. El pago lo procesa Mercado Pago.')}
            {cashAllowed && opt('payment', 'cash', 'Efectivo al retirar', `Reservamos tu pedido y pagás en el local${Number(settings?.cash_hold_days) > 0 ? `. Te lo guardamos ${settings.cash_hold_days} ${Number(settings.cash_hold_days) === 1 ? 'día' : 'días'}` : ''}`)}
          </div>
          {f.payment === 'mercadopago' && (
            <PaymentLogos />
          )}
        </div>
        <div><label htmlFor="co-notes" className="label">Notas (opcional)</label><textarea id="co-notes" maxLength={500} className="input min-h-[60px]" value={f.notes} onChange={set('notes')} placeholder="Aclaraciones para la entrega…" /></div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm">
          <input type="checkbox" required checked={f.accept} onChange={(e) => setF({ ...f, accept: e.target.checked })} className="mt-1 h-4 w-4 accent-[rgb(var(--accent))]" />
          <span className="text-muted">Leí y acepto los <Link to="/terminos" target="_blank" className="text-accent2 underline">Términos y condiciones</Link> y la <Link to="/privacidad" target="_blank" className="text-accent2 underline">Política de privacidad</Link>. Soy mayor de 18 años o compro con autorización de mi madre, padre o tutor.</span>
        </label>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        {err && <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}
      </div>
      <div className="space-y-1 border-t border-line p-5 text-sm">
        <div className="flex justify-between text-muted"><span>Productos</span><span>{money(totals.total)}</span></div>
        {totals.savings > 0 && <div className="flex justify-between text-emerald-300"><span>Ahorro por ofertas</span><span>-{money(totals.savings)}</span></div>}
        <div className="flex justify-between text-muted"><span>Envío</span><span>{f.delivery === 'pickup' ? 'Retiro gratis' : shipCost > 0 ? money(shipCost) : 'Gratis'}</span></div>
        <div className="flex justify-between pt-1 text-xl font-extrabold text-white"><span>Total</span><span>{money(total)}</span></div>
        <p className="text-xs text-muted">Precio final en pesos uruguayos, impuestos incluidos. Sin cargos extra. Tenés 5 días hábiles para arrepentirte (<Link to="/arrepentimiento" target="_blank" className="underline">ver cómo</Link>).</p>
        <button disabled={busy || !cartLines.length} className="btn-primary mt-3 w-full py-3.5 text-base">
          {busy ? 'Procesando…' : f.payment === 'mercadopago' ? <>🔒 Pagar {money(total)}</> : 'Reservar pedido'}
        </button>
      </div>
    </form>
  )
}

export default function CartDrawer() {
  const { ui, setUi, cartLines, totals, setQty, removeItem, categories } = useStore()
  const [step, setStep] = useState('cart')
  const [order, setOrder] = useState(null)
  const open = ui.cart
  const close = () => { setUi((u) => ({ ...u, cart: false })); setTimeout(() => { if (step === 'done') { setStep('cart'); setOrder(null) } }, 300) }
  const closeBtn = useRef(null)
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    if (!open) return
    const prev = document.activeElement
    setTimeout(() => closeBtn.current?.focus(), 50)
    const h = (e) => e.key === 'Escape' && setUi((u) => ({ ...u, cart: false }))
    document.addEventListener('keydown', h)
    return () => { document.removeEventListener('keydown', h); prev?.focus?.() }
  }, [open]) // eslint-disable-line

  return (
    <div className={`fixed inset-0 z-50 transition-[visibility] duration-300 ${open ? 'visible' : 'pointer-events-none invisible'}`}>
      <div onClick={close} className={`absolute inset-0 bg-black/60 transition ${open ? 'opacity-100' : 'opacity-0'}`} />
      <aside role="dialog" aria-modal="true" aria-label="Carrito de compras" className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line bg-panel shadow-2xl transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="text-lg font-bold text-white">{step === 'cart' ? `Tu carrito (${totals.count})` : step === 'checkout' ? 'Finalizar compra' : 'Comprobante'}</h3>
          <button ref={closeBtn} onClick={close} className="rounded-full p-2 hover:bg-white/10" aria-label="Cerrar carrito"><Icon.X /></button>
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
                      {l.product.images?.[0] ? <img src={thumb(l.product.images[0])} onError={fallback(l.product.images[0])} alt={l.product.name} loading="lazy" className="h-20 w-20 rounded-lg object-cover" /> : <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-base"><NoImage cat={categories.find((c) => c.id === l.product.category_id)} iconClass="h-8 w-8" /></div>}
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
