import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import ProductCard from './ProductCard'
import { Icon } from './Icons'

export default function Featured() {
  const { version, mergeProducts } = useStore()
  const [list, setList] = useState([])
  useEffect(() => {
    supabase.from('products').select('*').eq('featured', true).eq('active', true).order('sort_order').order('id').limit(24)
      .then(({ data }) => { setList(data || []); mergeProducts(data) })
  }, [version, mergeProducts])
  const ref = useRef(null)
  if (!list.length) return null
  const scroll = (d) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <section className="mx-auto max-w-7xl px-4 pt-12">
      <div className="mb-5 flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.25em] text-accent2">Lo más buscado</p>
          <h2 className="section-title">Productos destacados</h2>
        </div>
        <div className="hidden gap-2 sm:flex">
          <button onClick={() => scroll(-1)} className="btn-ghost !p-2" aria-label="Anterior"><Icon.Left /></button>
          <button onClick={() => scroll(1)} className="btn-ghost !p-2" aria-label="Siguiente"><Icon.Right /></button>
        </div>
      </div>
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2">
        {list.map((p) => (
          <div key={p.id} className="w-[72%] shrink-0 snap-start sm:w-[42%] md:w-[30%] lg:w-[23%]"><ProductCard p={p} /></div>
        ))}
      </div>
    </section>
  )
}
