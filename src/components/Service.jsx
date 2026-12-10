import { useState } from 'react'
import { waLink, WA_DISPLAY } from '../lib/whatsapp'
import { Icon } from './Icons'

export default function Service() {
  const [type, setType] = useState('repair')
  const [f, setF] = useState({ name: '', device: '', detail: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const send = (e) => {
    e.preventDefault()
    const msg = type === 'repair'
      ? `🔧 *Consulta de Servicio Técnico*\n\n👤 Nombre: ${f.name}\n🎮 Equipo: ${f.device}\n📝 Problema: ${f.detail}`
      : `📦 *Pedido por encargo*\n\n👤 Nombre: ${f.name}\n🛍️ Producto buscado: ${f.device}\n📝 Detalles: ${f.detail}`
    window.open(waLink(msg), '_blank', 'noopener')
  }
  return (
    <section id="servicio-tecnico" className="mx-auto max-w-7xl scroll-mt-28 px-4 pt-16">
      <div className="card relative overflow-hidden p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-accent2/15 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.25em] text-accent2">Servicio técnico & encargos</p>
            <h2 className="section-title mt-1">¿Buscás un equipo por encargo o necesitás servicio técnico?</h2>
            <p className="mt-3 text-muted">Reparamos y hacemos mantenimiento de consolas, controles, PC y celulares. Y si no encontrás lo que buscás en el catálogo, consultanos y lo buscamos por encargo.</p>
            <ul className="mt-5 grid grid-cols-2 gap-3 text-sm">
              {['🎮 Consolas', '🕹️ Joysticks y controles', '💻 PC y notebooks', '📱 Celulares', '🧹 Limpieza y mantenimiento', '📦 Productos por encargo'].map((t) => (
                <li key={t} className="rounded-xl border border-line bg-base/50 px-3 py-2">{t}</li>
              ))}
            </ul>
            <a href={waLink('¡Hola! Quiero hacer una consulta de servicio técnico.')} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm text-muted hover:text-white">
              <Icon.WhatsApp className="h-4 w-4 text-[#25D366]" /> {WA_DISPLAY}
            </a>
          </div>
          <form onSubmit={send} className="space-y-3 rounded-2xl border border-line bg-base/60 p-5">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setType('repair')} className={`chip ${type === 'repair' ? 'chip-on' : ''}`}>🔧 Reparación / Mantenimiento</button>
              <button type="button" onClick={() => setType('order')} className={`chip ${type === 'order' ? 'chip-on' : ''}`}>📦 Pedido por encargo</button>
            </div>
            <div><label className="label">Tu nombre</label><input className="input" required value={f.name} onChange={set('name')} /></div>
            <div><label className="label">{type === 'repair' ? 'Equipo (ej: PS4, joystick PS5, Samsung A54)' : 'Producto que buscás'}</label><input className="input" required value={f.device} onChange={set('device')} /></div>
            <div><label className="label">{type === 'repair' ? 'Contanos qué le pasa' : 'Detalles (modelo, color, presupuesto…)'}</label><textarea className="input min-h-[90px]" required value={f.detail} onChange={set('detail')} /></div>
            <button className="btn-wa w-full py-3"><Icon.WhatsApp className="h-5 w-5" /> Enviar consulta por WhatsApp</button>
          </form>
        </div>
      </div>
    </section>
  )
}
