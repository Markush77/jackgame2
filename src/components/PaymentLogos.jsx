import { useEffect, useState } from 'react'

// Logos oficiales que devuelve Mercado Pago con los medios de pago habilitados en la cuenta.
// Se piden una vez y se guardan en la sesión del navegador.
const KEY = 'jg_pay_methods_v1'
const ORDER = ['visa', 'master', 'oca', 'amex', 'cabal', 'lider', 'diners', 'debvisa', 'debmaster', 'debcabal', 'elo', 'discover', 'edenred']

function useMethods() {
  const [list, setList] = useState(() => { try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null } })
  useEffect(() => {
    if (list) return
    fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/jg-payments?action=methods`, { headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!Array.isArray(d)) return
        const seen = new Set(); const out = []
        for (const m of d) { // una sola tarjeta por marca (crédito y prepaga comparten logo)
          if (seen.has(m.id) || !m.thumb) continue
          seen.add(m.id); out.push({ id: m.id, name: m.name.replace(/ Prepaid$/, ''), thumb: m.thumb })
        }
        out.sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99))
        sessionStorage.setItem(KEY, JSON.stringify(out)); setList(out)
      })
      .catch(() => {})
  }, [list])
  return list
}

export default function PaymentLogos() {
  const list = useMethods()
  return (
    <div className="mt-2 rounded-xl border border-line bg-base/60 p-3">
      <p className="mb-2 text-xs text-muted">🔒 Pagás en la pantalla segura de Mercado Pago. Aceptamos:</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {(list || []).map((m) => (
          <span key={m.id} title={m.name} className="grid h-7 min-w-[44px] place-items-center rounded-md bg-white px-1.5">
            <img src={m.thumb} alt={m.name} loading="lazy" className="max-h-5 max-w-[48px] object-contain" onError={(e) => { e.currentTarget.replaceWith(Object.assign(document.createElement('b'), { textContent: m.name, className: 'text-[10px] text-[#1d1d1b]' })) }} />
          </span>
        ))}
        <span className="grid h-7 place-items-center rounded-md bg-[#00b1ea] px-2 text-[11px] font-bold text-white" title="Dinero en cuenta de Mercado Pago">Mercado Pago</span>
        <span className="grid h-7 place-items-center rounded-md bg-white px-2 text-[11px] font-bold text-[#1d1d1b]" title="Tarjeta prepaga Mastercard">Prex</span>
      </div>
      <p className="mt-2 text-[11px] text-muted">Crédito hasta 12 cuotas · Débito · Prepagas (Prex, Mastercard y Visa) · Dinero en Mercado Pago</p>
    </div>
  )
}
