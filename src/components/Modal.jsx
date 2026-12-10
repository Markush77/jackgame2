import { useEffect, useRef, useId } from 'react'
import { Icon } from './Icons'

export default function Modal({ open, onClose, children, wide = false, title, label }) {
  const box = useRef(null)
  const id = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const h = (e) => {
      if (e.key === 'Escape') return closeRef.current()
      if (e.key !== 'Tab' || !box.current) return
      // Mantiene el foco dentro de la ventana
      const els = [...box.current.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')]
      if (!els.length) return
      const first = els[0], last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    setTimeout(() => box.current?.focus(), 30)
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; prev?.focus?.() }
  }, [open])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={title ? id : undefined} aria-label={title ? undefined : label} onClick={(e) => e.stopPropagation()} className={`card outline-none relative max-h-[94vh] w-full animate-fadeIn overflow-y-auto rounded-b-none !bg-panel shadow-2xl sm:rounded-2xl ${wide ? 'max-w-5xl' : 'max-w-xl'}`}>
        {title && <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-panel px-5 py-4"><h3 id={id} className="text-lg font-bold text-white">{title}</h3></div>}
        <button onClick={onClose} className="absolute right-3 top-3 z-20 rounded-full bg-black/50 p-2 hover:bg-black/80" aria-label="Cerrar"><Icon.X className="h-5 w-5" /></button>
        {children}
      </div>
    </div>
  )
}
