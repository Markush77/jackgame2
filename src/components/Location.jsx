import { useState } from 'react'
import { HOURS_TEXT } from '../lib/hours'
import { waLink, WA_DISPLAY } from '../lib/whatsapp'
import OpenBadge from './OpenBadge'
import { Icon } from './Icons'

export const SOCIAL = {
  instagram: 'https://www.instagram.com/jackgame_2_/',
  facebook: 'https://www.facebook.com/people/JACK-GAME-2/61589761588545/',
}
const ADDRESS = 'Bulevar Artigas 428, Paso de los Toros, Tacuarembó, Uruguay'
const MAP_Q = encodeURIComponent('Bulevar Artigas 428, Paso de los Toros, Uruguay')

export default function Location() {
  const [map, setMap] = useState(false)
  return (
    <section id="ubicacion" className="mx-auto max-w-7xl scroll-mt-28 px-4 pt-16">
      <p className="text-xs font-bold uppercase tracking-[.25em] text-accent2">Visitanos</p>
      <h2 className="section-title mb-5">Ubicación y horarios</h2>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card overflow-hidden lg:col-span-3">
          {map ? (
            <iframe title="Mapa de Google con la ubicación de Jack Game 2" src={`https://www.google.com/maps?q=${MAP_Q}&z=17&output=embed`} className="h-[320px] w-full border-0 lg:h-full lg:min-h-[380px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          ) : (
            <div className="bg-grid flex h-[320px] w-full flex-col items-center justify-center gap-3 p-6 text-center lg:h-full lg:min-h-[380px]">
              <Icon.Pin className="h-10 w-10 text-accent" />
              <p className="font-semibold text-white">{ADDRESS}</p>
              <button onClick={() => setMap(true)} className="btn-primary">Ver mapa</button>
              <p className="max-w-sm text-xs text-muted">El mapa lo provee Google y se carga solo si lo pedís (puede usar cookies de Google).</p>
            </div>
          )}
        </div>
        <div className="space-y-4 lg:col-span-2">
          <div className="card p-5">
            <div className="flex items-start gap-3">
              <Icon.Pin className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div><p className="font-semibold text-white">Dirección</p><p className="text-sm text-muted">{ADDRESS}</p>
                <a href={`https://www.google.com/maps/search/?api=1&query=${MAP_Q}`} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm text-accent hover:underline">Cómo llegar →</a></div>
            </div>
          </div>
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between gap-2"><p className="flex items-center gap-2 font-semibold text-white"><Icon.Clock className="h-5 w-5 text-accent" /> Horarios</p><OpenBadge compact /></div>
            <ul className="space-y-2 text-sm">
              {HOURS_TEXT.map((h) => <li key={h.days} className="flex justify-between border-b border-line/50 pb-2 last:border-0"><span className="text-muted">{h.days}</span><span className="font-semibold text-white">{h.hours}</span></li>)}
            </ul>
          </div>
          <div className="card flex flex-wrap gap-2 p-5">
            <a href={waLink()} target="_blank" rel="noreferrer" className="btn-wa flex-1 text-sm"><Icon.WhatsApp className="h-4 w-4" /> {WA_DISPLAY}</a>
            <a href={SOCIAL.instagram} target="_blank" rel="noreferrer" className="btn-ghost flex-1 text-sm"><Icon.Instagram className="h-4 w-4 text-pink-400" /> Instagram</a>
            <a href={SOCIAL.facebook} target="_blank" rel="noreferrer" className="btn-ghost flex-1 text-sm"><Icon.Facebook className="h-4 w-4 text-blue-400" /> Facebook</a>
          </div>
        </div>
      </div>
    </section>
  )
}
