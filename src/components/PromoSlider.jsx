import { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { Icon } from './Icons'

// Carrusel de promociones / marcas. Se administra en Panel → Banners y fondo.
export default function PromoSlider() {
  const { banners } = useStore()
  const list = banners.filter((b) => b.active)
  const [i, setI] = useState(0)
  const [pause, setPause] = useState(false)
  const touch = useRef(null)
  const n = list.length
  const go = (k) => setI((x) => (x + k + n) % n)

  useEffect(() => { if (i >= n) setI(0) }, [n, i])
  useEffect(() => {
    if (n < 2 || pause) return
    const t = setInterval(() => { if (!document.hidden) setI((x) => (x + 1) % n) }, 5000)
    return () => clearInterval(t)
  }, [n, pause])

  if (!n) return null
  const open = (b) => {
    if (!b.link) return
    if (/^https?:\/\//.test(b.link)) window.open(b.link, '_blank', 'noopener')
    else window.location.assign(b.link.startsWith('/') ? b.link : `/${b.link}`)
  }
  return (
    <section aria-roledescription="carrusel" aria-label="Promociones" className="mx-auto max-w-7xl px-4 pt-4"
      onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
      <div className="relative overflow-hidden rounded-2xl border border-line bg-base"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; setPause(true) }}
        onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - (touch.current ?? 0); if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); setPause(false) }}>
        <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
          {list.map((b, k) => (
            <div key={b.id} className="w-full shrink-0" aria-hidden={k !== i}>
              <img src={b.image_url} alt={b.alt || 'Promoción'} loading={k === 0 ? 'eager' : 'lazy'} decoding="async"
                onClick={() => open(b)} className={`aspect-[12/5] w-full object-cover md:aspect-[16/5] ${b.link ? 'cursor-pointer' : ''}`} />
            </div>
          ))}
        </div>
        {n > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Anterior" className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/80 md:block"><Icon.Left /></button>
            <button onClick={() => go(1)} aria-label="Siguiente" className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/80 md:block"><Icon.Right /></button>
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
              {list.map((b, k) => <button key={b.id} onClick={() => setI(k)} aria-label={`Ver promoción ${k + 1}`} className={`h-2 rounded-full transition-all ${k === i ? 'w-6 bg-white' : 'w-2 bg-white/50'}`} />)}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
