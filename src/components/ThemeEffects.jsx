import { useEffect, useRef } from 'react'
import { useStore } from '../lib/store'

// Nieve (Navidad), confeti (Aniversario), murciélagos/hojas (Halloween), pétalos (Pascua)
const CONF = {
  christmas: { n: 70, colors: ['#ffffff', '#e5f3ff'], shape: 'snow', speed: [0.4, 1.2] },
  anniversary: { n: 55, colors: ['#eab308', '#fbbf24', '#f472b6', '#38bdf8', '#a78bfa'], shape: 'confetti', speed: [0.8, 1.8] },
  halloween: { n: 22, colors: ['#f97316', '#a855f7'], shape: 'dot', speed: [0.3, 0.8] },
  easter: { n: 30, colors: ['#f9a8d4', '#fde68a', '#bbf7d0', '#c4b5fd'], shape: 'dot', speed: [0.3, 0.9] },
}

export default function ThemeEffects() {
  const { settings } = useStore()
  const ref = useRef(null)
  const theme = settings?.theme
  useEffect(() => {
    const cfg = CONF[theme]
    const c = ref.current
    if (!cfg || !c || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = c.getContext('2d')
    let w, h, raf
    const resize = () => { w = c.width = window.innerWidth; h = c.height = window.innerHeight }
    resize(); window.addEventListener('resize', resize)
    const rnd = (a, b) => a + Math.random() * (b - a)
    const parts = Array.from({ length: cfg.n }, () => ({
      x: rnd(0, w), y: rnd(-h, h), r: rnd(1.5, 4), v: rnd(...cfg.speed), d: rnd(-0.5, 0.5),
      c: cfg.colors[Math.floor(Math.random() * cfg.colors.length)], a: rnd(0, Math.PI * 2), s: rnd(0.02, 0.08),
    }))
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of parts) {
        p.y += p.v; p.a += p.s; p.x += p.d + Math.sin(p.a) * 0.4
        if (p.y > h + 10) { p.y = -10; p.x = rnd(0, w) }
        ctx.fillStyle = p.c
        ctx.globalAlpha = cfg.shape === 'snow' ? 0.8 : cfg.shape === 'dot' ? 0.35 : 0.9
        if (cfg.shape === 'confetti') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore()
        } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill() }
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); ctx.clearRect(0, 0, w, h) }
  }, [theme])
  if (!CONF[theme]) return null
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[70]" />
}
