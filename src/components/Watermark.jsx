import { useStore } from '../lib/store'

// Foto del local de fondo, muy suave (marca de agua). Se elige en Panel → Banners y fondo.
export default function Watermark() {
  const { settings } = useStore()
  if (!settings?.bg_url) return null
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <img src={settings.bg_url} alt="" className="h-full w-full object-cover grayscale" style={{ opacity: (settings.bg_opacity ?? 8) / 100 }} />
    </div>
  )
}
