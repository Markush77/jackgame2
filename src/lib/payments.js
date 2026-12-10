const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

// Crea la preferencia de Mercado Pago en el servidor y redirige al checkout seguro
export async function startPayment(orderId) {
  const r = await fetch(`${URL}/functions/v1/jg-payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ action: 'create', order_id: orderId }),
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok || !data.init_point) throw new Error(data.error || 'No se pudo iniciar el pago')
  window.location.href = data.init_point
}
