import { useStore } from '../lib/store'

export default function Logo({ className = '' }) {
  const { settings } = useStore()
  const theme = settings?.theme
  if (settings?.logo_url) {
    return (
      <span className={`relative inline-flex items-center ${className}`}>
        <img src={settings.logo_url} alt="Jack Game 2" className="h-10 w-auto max-w-[160px] object-contain sm:h-11" />
        {theme === 'christmas' && <span className="absolute -left-2 -top-3 text-lg">🎅</span>}
      </span>
    )
  }
  return (
    <span className={`relative inline-flex select-none items-center gap-2 ${className}`} aria-label="Jack Game 2">
      <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent2 text-lg font-black text-white shadow-lg shadow-accent/30">
        JG
        {theme === 'christmas' && <span className="absolute -right-2 -top-3 rotate-12 text-base">🎅</span>}
        {theme === 'halloween' && <span className="absolute -right-2 -top-3 text-base">🎃</span>}
        {theme === 'anniversary' && <span className="absolute -right-2 -top-3 text-base">🎉</span>}
        {theme === 'easter' && <span className="absolute -right-2 -top-3 text-base">🐣</span>}
      </span>
      <span className="leading-none">
        <span className="block text-lg font-extrabold tracking-tight text-white">JACK GAME <span className="grad-text">2</span></span>
        <span className="block text-[10px] font-semibold uppercase tracking-[.2em] text-muted">Tech · Gaming</span>
      </span>
    </span>
  )
}
