import { useEffect } from 'react'
import { Icon } from './Icons'

export default function Modal({ open, onClose, children, wide = false, title }) {
  useEffect(() => {
    if (!open) return
    const h = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className={`card relative max-h-[94vh] w-full animate-fadeIn overflow-y-auto rounded-b-none !bg-panel shadow-2xl sm:rounded-2xl ${wide ? 'max-w-5xl' : 'max-w-xl'}`}>
        {title && <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-panel px-5 py-4"><h3 className="text-lg font-bold text-white">{title}</h3></div>}
        <button onClick={onClose} className="absolute right-3 top-3 z-20 rounded-full bg-black/50 p-2 hover:bg-black/80" aria-label="Cerrar"><Icon.X className="h-5 w-5" /></button>
        {children}
      </div>
    </div>
  )
}
