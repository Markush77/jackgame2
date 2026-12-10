import { Link } from 'react-router-dom'
import Logo from './Logo'
import { SOCIAL } from './Location'
import { waLink, WA_DISPLAY } from '../lib/whatsapp'
import { Icon } from './Icons'

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line/60 bg-panel/40">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div><Logo /><p className="mt-3 text-sm text-muted">Tecnología, videojuegos, periféricos, accesorios y servicio técnico en Paso de los Toros, Tacuarembó.</p></div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">Contacto</p>
          <p className="text-muted">Bulevar Artigas 428, Paso de los Toros</p>
          <a href={waLink()} target="_blank" rel="noreferrer" className="text-muted hover:text-white">WhatsApp {WA_DISPLAY}</a>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">Seguinos</p>
          <div className="flex gap-2">
            <a href={SOCIAL.instagram} target="_blank" rel="noreferrer" className="btn-ghost !p-2" aria-label="Instagram"><Icon.Instagram /></a>
            <a href={SOCIAL.facebook} target="_blank" rel="noreferrer" className="btn-ghost !p-2" aria-label="Facebook"><Icon.Facebook /></a>
            <a href={waLink()} target="_blank" rel="noreferrer" className="btn-ghost !p-2" aria-label="WhatsApp"><Icon.WhatsApp /></a>
          </div>
        </div>
      </div>
      <div className="border-t border-line/60 py-4 text-center text-xs text-muted">© {new Date().getFullYear()} Jack Game 2 · <Link to="/admin" className="hover:text-white">Acceso administración</Link></div>
    </footer>
  )
}
