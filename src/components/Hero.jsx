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
  if (bg && settings?.banner_full) {
    return (
      <section className="relative border-b border-line/50">
        <h1 className="sr-only">Jack Game 2 · {title}</h1>
        <div className="mx-auto max-w-7xl px-4 py-5 md:py-8">
          <a href="#catalogo" aria-label="Ver catálogo" className="block overflow-hidden rounded-2xl border border-line shadow-2xl shadow-accent/10 md:rounded-3xl">
            <img src={bg} alt="Jack Game 2 · Tienda de tecnología y gaming en Paso de los Toros" fetchpriority="high" className="block h-auto w-full" />
          </a>
          <div className="mt-4 flex flex-wrap items-center gap-3 md:hidden">
            <OpenBadge />
            <a href={waLink('¡Hola Jack Game 2! Quiero hacer una consulta.')} target="_blank" rel="noreferrer" className="btn-wa text-sm"><Icon.WhatsApp className="h-4 w-4" /> WhatsApp</a>
          </div>
        </div>
      </section>
    )
  }
  return (
    <section className="bg-grid relative overflow-hidden border-b border-line/50">
      {bg && (
        <>
          <img src={bg} alt="" aria-hidden="true" fetchpriority="high" className="absolute inset-0 h-full w-full object-cover" />
          {/* velo oscuro: el texto siempre se lee, sea cual sea la foto */}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--bg)/.80),rgb(var(--bg)/.65))] md:bg-[linear-gradient(90deg,rgb(var(--bg)/.92)_0%,rgb(var(--bg)/.72)_50%,rgb(var(--bg)/.35)_100%)]" />
        </>
      )}
      <div className="relative mx-auto max-w-7xl px-4 py-12 md:py-20">
        <div className="max-w-2xl animate-fadeIn">
          <OpenBadge />
          {themed && <p className="mt-4 text-sm font-bold uppercase tracking-widest text-accent2">{themed.title}</p>}
          <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            {title.split(' ').slice(0, -1).join(' ')} <span className="grad-text">{title.split(' ').slice(-1)}</span>
          </h1>
          <p className="mt-4 max-w-lg text-muted">{settings?.banner_subtitle}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#catalogo" className="btn-primary">Ver catálogo</a>
            <a href="#servicio-tecnico" className="btn-ghost"><Icon.Wrench className="h-4 w-4" /> Servicio técnico</a>
            <a href={waLink('¡Hola Jack Game 2! Quiero hacer una consulta.')} target="_blank" rel="noreferrer" className="btn-wa"><Icon.WhatsApp className="h-4 w-4" /> WhatsApp</a>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm text-muted"><Icon.Pin className="h-4 w-4 text-accent2" /> Bulevar Artigas 428, Paso de los Toros · Envíos a todo el país</p>
        </div>
      </div>
    </section>
  )
}
