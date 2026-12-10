import { useState } from 'react'
import { useStore } from '../lib/store'
import Modal from './Modal'

// Se renderiza solo si existen fotos cargadas en store_photos
export default function Gallery() {
  const { photos } = useStore()
  const [sel, setSel] = useState(null)
  if (!photos.length) return null
  return (
    <section id="local" className="mx-auto max-w-7xl px-4 pt-16">
      <p className="text-xs font-bold uppercase tracking-[.25em] text-accent2">Nuestro local</p>
      <h2 className="section-title mb-5">Conocé Jack Game 2</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {photos.map((ph, i) => (
          <button key={ph.id} onClick={() => setSel(ph)} className={`overflow-hidden rounded-2xl border border-line ${i === 0 ? 'col-span-2 row-span-2' : ''}`}>
            <img src={ph.url} alt={ph.caption || 'Local Jack Game 2'} loading="lazy" className="aspect-square h-full w-full object-cover transition duration-500 hover:scale-105" />
          </button>
        ))}
      </div>
      <Modal open={!!sel} onClose={() => setSel(null)} wide label="Foto del local">
        {sel && <div><img src={sel.url} alt="" className="max-h-[85vh] w-full object-contain" />{sel.caption && <p className="p-4 text-center text-muted">{sel.caption}</p>}</div>}
      </Modal>
    </section>
  )
}
