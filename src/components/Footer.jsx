import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import Logo from './Logo'
import { SOCIAL } from './Location'
import { waLink, WA_DISPLAY } from '../lib/whatsapp'
import { Icon } from './Icons'

export default function Footer() {
  const { settings } = useStore()
  const legal = settings?.legal_name?.trim()
  const rut = settings?.rut?.trim()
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
      <nav aria-label="Información legal" className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-5 gap-y-2 border-t border-line/60 px-4 py-4 text-sm">
        <Link to="/terminos" className="text-muted hover:text-white">Términos y condiciones</Link>
        <Link to="/privacidad" className="text-muted hover:text-white">Privacidad</Link>
        <Link to="/devoluciones" className="text-muted hover:text-white">Cambios y devoluciones</Link>
        <Link to="/arrepentimiento" className="font-semibold text-white underline">Botón de arrepentimiento</Link>
      </nav>
      <div className="border-t border-line/60 px-4 py-4 text-center text-xs text-muted">
        <p>© {new Date().getFullYear()} {legal || 'Jack Game 2'}{rut && <> · RUT {rut}</>} · Bulevar Artigas 428, Paso de los Toros, Tacuarembó, Uruguay</p>
        <p className="mt-1">Precios en pesos uruguayos con impuestos incluidos. Imágenes ilustrativas; algunas piezas promocionales se crearon con IA. Las marcas pertenecen a sus dueños. · <Link to="/admin" className="hover:text-white">Acceso administración</Link></p>
        <p className="mt-3 text-[11px] opacity-60">
          Web hecha por <a href={`https://wa.me/59899256155?text=${encodeURIComponent('Hola Marcos! Vi la web de Jack Game 2 y me interesa una web.')}`} target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-white hover:underline">Marcos Romero</a>
        </p>
      </div>
    </footer>
  )
}
