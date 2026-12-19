import { useEffect, useRef, useState } from 'react'

const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const MP_PUBLIC_KEY = import.meta.env.VITE_MP_PUBLIC_KEY || ''

let sdk
const loadSdk = () => (sdk ??= new Promise((res, rej) => {
  if (window.MercadoPago) return res(window.MercadoPago)
  const s = document.createElement('script')
  s.src = 'https://sdk.mercadopago.com/js/v2'
  s.onload = () => res(window.MercadoPago)
  s.onerror = () => { sdk = null; rej(new Error('No se pudo cargar el formulario de tarjeta. Probá recargar la página o usá el botón de abajo.')) }
  document.head.appendChild(s)
}))

// Formulario de tarjeta de Mercado Pago dentro de la web: no pide cuenta de Mercado Pago.
// Los datos de la tarjeta los procesa Mercado Pago; nosotros solo recibimos un token de un solo uso.
export default function CardPayment({ order, onResult }) {
  const box = useRef(null)
  const [state, setState] = useState('loading') // loading | ready | error
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let ctrl, dead = false
    const id = `mp-card-${order.id}`
    loadSdk().then((MercadoPago) => {
      if (dead || !box.current) return
      box.current.id = id
      const mp = new MercadoPago(MP_PUBLIC_KEY, { locale: 'es-UY' })
      return mp.bricks().create('cardPayment', id, {
        initialization: { amount: Number(order.total), payer: { email: order.customer_email || '' } },
        customization: {
          paymentMethods: { maxInstallments: 12 },
          visual: { style: { theme: 'dark' }, texts: { formSubmit: 'Pagar' } },
        },
        callbacks: {
          onReady: () => !dead && setState('ready'),
          onError: (e) => { console.error(e); if (!dead && e?.type === 'critical') { setState('error'); setMsg('No se pudo cargar el formulario de tarjeta.') } },
          onSubmit: async (form) => {
            setMsg('')
            const r = await fetch(`${URL}/functions/v1/jg-payments`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` },
              body: JSON.stringify({ action: 'pay', order_id: order.id, form }),
            }).catch(() => null)
            const data = (await r?.json().catch(() => null)) || {}
            if (r?.ok && data.status === 'approved') { onResult?.('approved'); return }
            const text = data.detail || data.error || 'No se pudo procesar el pago. Intentá de nuevo.'
            setMsg(text)
            onResult?.('rejected', text)
            throw new Error(text) // el formulario queda habilitado para reintentar
          },
        },
      })
    }).then((c) => { if (dead) c?.unmount(); else ctrl = c })
      .catch((e) => { if (!dead) { setState('error'); setMsg(e.message) } })
    return () => { dead = true; ctrl?.unmount() }
  }, [order.id, order.total, order.customer_email, onResult])

  return (
    <div className="mt-5 text-left">
      {state === 'loading' && <p className="py-6 text-center text-sm text-muted">Cargando formulario de pago seguro…</p>}
      <div ref={box} />
      {msg && <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{msg}</p>}
      {state !== 'error' && <p className="mt-2 text-center text-xs text-muted">🔒 Pago procesado por Mercado Pago. No necesitás tener cuenta.</p>}
    </div>
  )
}
