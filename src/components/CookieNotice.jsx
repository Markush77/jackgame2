import { useState } from 'react'
import { Link } from 'react-router-dom'

const KEY = 'jg2-cookie-notice-v1'

// Solo usamos almacenamiento estrictamente necesario (carrito y sesión): aviso informativo
export default function CookieNotice() {
  const [seen, setSeen] = useState(() => { try { return !!localStorage.getItem(KEY) } catch { return true } })
  if (seen) return null
  const ok = () => { try { localStorage.setItem(KEY, new Date().toISOString()) } catch { /* */ } setSeen(true) }
  return (
    <div role="region" aria-label="Aviso de cookies" className="fixed inset-x-3 bottom-3 z-[75] mx-auto max-w-2xl animate-fadeIn sm:bottom-5">
      <div className="card flex flex-col gap-3 !bg-panel p-4 text-sm shadow-2xl sm:flex-row sm:items-center">
        <p className="flex-1 text-ink/90">🍪 Este sitio <b>no usa cookies de publicidad ni de seguimiento</b>. Solo guardamos en tu navegador tu carrito y tu sesión, que son necesarios para comprar. <Link to="/privacidad" className="text-accent2 underline">Más info</Link></p>
        <button onClick={ok} className="btn-primary shrink-0 !py-2 text-sm">Entendido</button>
      </div>
    </div>
  )
}
