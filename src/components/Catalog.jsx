import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { fromPrice } from '../lib/format'
import ProductCard from './ProductCard'

const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function Catalog({ query, setQuery }) {
  const { products, categories, loading } = useStore()
  const [cat, setCat] = useState('all')
  const [onlyOffer, setOnlyOffer] = useState(false)
  const [onlyStock, setOnlyStock] = useState(false)
  const [sort, setSort] = useState('default')

  const usedCats = useMemo(() => categories.filter((c) => products.some((p) => p.active && p.category_id === c.id)), [categories, products])

  const list = useMemo(() => {
    const words = norm(query).split(/\s+/).filter(Boolean)
    let r = products.filter((p) => p.active)
      .filter((p) => cat === 'all' || p.category_id === Number(cat))
      .filter((p) => !onlyOffer || fromPrice(p).onOffer)
      .filter((p) => !onlyStock || p.stock > 0)
      .filter((p) => {
        if (!words.length) return true
        const catName = categories.find((c) => c.id === p.category_id)?.name
        const hay = norm(`${p.name} ${p.description} ${catName} ${(p.variants || []).map((v) => v.name).join(' ')}`)
        return words.every((w) => hay.includes(w))
      })
    if (sort === 'price-asc') r = [...r].sort((a, b) => fromPrice(a).final - fromPrice(b).final)
    if (sort === 'price-desc') r = [...r].sort((a, b) => fromPrice(b).final - fromPrice(a).final)
    return r
  }, [products, categories, query, cat, onlyOffer, onlyStock, sort])

  return (
    <section id="catalogo" className="mx-auto max-w-7xl scroll-mt-28 px-4 pt-14">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.25em] text-accent2">Tienda</p>
          <h2 className="section-title">Catálogo</h2>
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar productos" className="input !w-auto !py-2 text-sm">
          <option value="default">Ordenar: recomendados</option>
          <option value="price-asc">Menor precio</option>
          <option value="price-desc">Mayor precio</option>
        </select>
      </div>
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <button aria-pressed={cat === 'all'} onClick={() => setCat('all')} className={`chip shrink-0 ${cat === 'all' ? 'chip-on' : ''}`}>Todos</button>
        {usedCats.map((c) => (
          <button key={c.id} aria-pressed={cat === String(c.id)} onClick={() => setCat(String(c.id))} className={`chip shrink-0 ${cat === String(c.id) ? 'chip-on' : ''}`}>{c.name}</button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-4 text-sm">
        {[['Solo ofertas', onlyOffer, setOnlyOffer], ['Solo con stock', onlyStock, setOnlyStock]].map(([l, v, s]) => (
          <button key={l} type="button" role="switch" aria-checked={v} onClick={() => s(!v)} className="flex items-center gap-2 text-muted">
            <span aria-hidden className={`relative h-6 w-11 rounded-full transition ${v ? 'bg-accent' : 'bg-line'}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${v ? 'left-[22px]' : 'left-0.5'}`} />
            </span>
            <span>{l}</span>
          </button>
        ))}
        {query && <button onClick={() => setQuery('')} className="chip">Búsqueda: “{query}” ✕</button>}
        <span className="ml-auto text-muted">{list.length} producto{list.length !== 1 && 's'}</span>
      </div>
      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="card aspect-[3/4] animate-pulse" />)}
        </div>
      ) : list.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      ) : (
        <div className="card p-10 text-center text-muted">No encontramos productos con esos filtros. ¿Buscás algo puntual? <a href="#servicio-tecnico" className="text-accent underline">Pedilo por encargo</a>.</div>
      )}
    </section>
  )
}
