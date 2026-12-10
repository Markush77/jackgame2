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
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--bg)/.80),rgb(var(--bg)/.65))] md:bg-[linear-gradient(90deg,rgb(var(--bg)/.92)_0%,rgb(var(--bg)/.72)_50%,rgb(var(--bg)/.35)_100%)]" />
        </>
      )}
      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-16">
        <div className="animate-fadeIn">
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
        <div className="relative">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-lg">
              <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-br from-accent/40 to-accent2/30 blur-3xl" />
              <div className="relative grid h-full grid-cols-2 gap-3">
                {[['ps5', 'PlayStation 5 Slim'], ['gta6', 'Grand Theft Auto VI'], ['vespa', 'Vespa eléctrica infantil'], ['parlante', 'Parlante torre Bluetooth']].map(([n, alt], i) => (
                  <img key={n} src={`/products/thumb/${n}.webp`} alt={alt} width="480" height="480" className={`h-full w-full rounded-2xl border border-line object-cover shadow-xl ${i % 2 ? 'translate-y-4' : ''}`} />
                ))}
              </div>
            </div>
        </div>
      </div>
    </section>
  )
}
