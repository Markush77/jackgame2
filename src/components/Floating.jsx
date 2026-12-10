import { useStore } from '../lib/store'
import { waLink } from '../lib/whatsapp'
import { Icon } from './Icons'

export function WhatsAppFloat() {
  return (
    <a href={waLink('¡Hola Jack Game 2! 👋')} target="_blank" rel="noreferrer" aria-label="Escribinos por WhatsApp"
      className="fixed bottom-20 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/40 transition hover:scale-110">
      <Icon.WhatsApp className="h-7 w-7" />
      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#25D366]/40" />
    </a>
  )
}

export function Toast() {
  const { ui } = useStore()
  if (!ui.toast) return null
  return (
    <div className="fixed bottom-36 left-1/2 z-[80] -translate-x-1/2 animate-fadeIn">
      <div className={`rounded-xl px-4 py-2.5 text-sm font-semibold shadow-2xl ${ui.toast.type === 'err' ? 'bg-red-600 text-white' : 'bg-white text-black'}`}>{ui.toast.msg}</div>
    </div>
  )
}
