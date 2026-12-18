import { useStore } from '../lib/store'
import { THEME_BANNER } from '../lib/themes'
import { waLink } from '../lib/whatsapp'
import { Icon } from './Icons'
import OpenBadge from './OpenBadge'

export default function Hero() {
  const { settings } = useStore()
  const themed = THEME_BANNER[settings?.theme]
  const title = settings?.banner_title || 'Tecnología, gaming y accesorios'
  const bg = settings?.banner_url
  return (
    <section className="bg-grid relative overflow-hidden border-b border-line/50">
      {bg && (
        <>
          <img src={bg} alt="" aria-hidden="true" fetchpriority="high" className="absolute inset-0 h-full w-full object-cover" />
          {/* velo oscuro: el texto siempre se lee, sea cual sea la foto */}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--bg)/.80),rgb(var(--bg)/.65))] md:bg-[linear-gradient(90deg,rgb(var(--bg)/.96)_0%,rgb(var(--bg)/.88)_42%,rgb(var(--bg)/.45)_70%,rgb(var(--bg)/.3)_100%)]" />
        </>
      )}
      <div className="relative mx-auto max-w-7xl px-4 py-7 md:py-14">
        <div className="max-w-2xl animate-fadeIn">
          <OpenBadge />
          {themed && <p className="mt-3 text-xs sm:mt-4 sm:text-sm font-bold uppercase tracking-widest text-accent2">{themed.title}</p>}
          <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-white sm:mt-3 sm:text-5xl">
            {title.split(' ').slice(0, -1).join(' ')} <span className="grad-text">{title.split(' ').slice(-1)}</span>
          </h1>
          <p className="mt-3 max-w-lg text-sm text-muted sm:mt-4 sm:text-base">{settings?.banner_subtitle}</p>
          <div className="mt-5 flex flex-wrap gap-2 sm:mt-6 sm:gap-3">
            <a href="#catalogo" className="btn-primary">Ver catálogo</a>
            <a href="#servicio-tecnico" className="btn-ghost"><Icon.Wrench className="h-4 w-4" /> Servicio técnico</a>
            <a href={waLink('¡Hola Jack Game 2! Quiero hacer una consulta.')} target="_blank" rel="noreferrer" className="btn-wa"><Icon.WhatsApp className="h-4 w-4" /> WhatsApp</a>
          </div>
          <p className="mt-5 hidden items-center gap-2 text-sm text-muted sm:flex"><Icon.Pin className="h-4 w-4 text-accent2" /> Bulevar Artigas 428, Paso de los Toros · Envíos a todo el país</p>
        </div>
      </div>
    </section>
  )
}
