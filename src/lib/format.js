export const money = (n) =>
  '$U ' + Number(n || 0).toLocaleString('es-UY', { minimumFractionDigits: 0, maximumFractionDigits: 0 })

export const STATUS = {
  pending: { label: 'Pendiente', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  confirmed: { label: 'Confirmado', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  ready: { label: 'Listo para retirar / enviado', cls: 'bg-violet-500/15 text-violet-300 border-violet-500/40' },
  delivered: { label: 'Entregado', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  cancelled: { label: 'Cancelado', cls: 'bg-red-500/15 text-red-300 border-red-500/40' },
}
export const DELIVERY = { pickup: 'Retiro en el local (Bulevar Artigas 428)', shipping: 'Envío a domicilio' }
export const ZONE = { local: 'Paso de los Toros', interior: 'Interior del país' }
export const deliveryText = (o) => o.delivery_method === 'shipping' ? `Envío a domicilio${o.shipping_zone ? ` (${ZONE[o.shipping_zone]})` : ''}` : DELIVERY.pickup
export const PAYMENT = { cash: 'Efectivo al retirar', transfer: 'Transferencia bancaria', mercadopago: 'Pago online (Mercado Pago)' }
export const PAY_STATUS = {
  unpaid: { label: 'A pagar en el local', cls: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/40' },
  pending: { label: 'Esperando pago', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  paid: { label: 'Pagado ✔', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  rejected: { label: 'Pago rechazado', cls: 'bg-red-500/15 text-red-300 border-red-500/40' },
  expired: { label: 'Pago vencido', cls: 'bg-red-500/15 text-red-300 border-red-500/40' },
  refunded: { label: 'Reintegrado', cls: 'bg-violet-500/15 text-violet-300 border-violet-500/40' },
}
export const canPayOnline = (o) => o.payment_method === 'mercadopago' && ['pending', 'rejected'].includes(o.payment_status) && o.status !== 'cancelled'

export const fmtDate = (d) =>
  new Date(d).toLocaleString('es-UY', { timeZone: 'America/Montevideo', dateStyle: 'short', timeStyle: 'short' })

// Precio efectivo de un producto (o variante)
export function priceInfo(p, variantName) {
  const v = p.variants?.length ? p.variants.find((x) => x.name === variantName) || null : null
  const base = Number(v ? v.price : p.price)
  const offer = v ? (v.offer_price !== undefined && v.offer_price !== null && v.offer_price !== '' ? Number(v.offer_price) : null) : p.offer_price !== null ? Number(p.offer_price) : null
  const onOffer = !!p.offer_active && offer !== null && offer < base
  const final = onOffer ? offer : base
  return { base, final, onOffer, pct: onOffer ? Math.round((1 - final / base) * 100) : 0 }
}

// Rango "desde" para productos con variantes
export function fromPrice(p) {
  if (!p.variants?.length) return priceInfo(p)
  const infos = p.variants.map((v) => priceInfo(p, v.name))
  return infos.reduce((a, b) => (b.final < a.final ? b : a))
}
