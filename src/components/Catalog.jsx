import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import ProductCard from './ProductCard'

const PAGE = 48

// Categorías con productos activos (sumando los de sus subcategorías)
export function useCategoryTree() {
  const { categories, categoryCounts } = useStore()
  return useMemo(() => {
    const kids = {}
    for (const c of categories) if (c.parent_id) (kids[c.parent_id] ||= []).push(c)
    const count = (c) => (categoryCounts[c.id] || 0) + (kids[c.id] || []).reduce((a, k) => a + (categoryCounts[k.id] || 0), 0)
    const top = categories.filter((c) => !c.parent_id || !categories.some((p) => p.id === c.parent_id))
      .map((c) => ({ ...c, n: count(c), kids: (kids[c.id] || []).map((k) => ({ ...k, n: categoryCounts[k.id] || 0 })).filter((k) => k.n > 0) }))
      .filter((c) => c.n > 0)
    const parentOf = (id) => categories.find((c) => c.id === id)?.parent_id || null
    return { top, parentOf }
  }, [categories, categoryCounts])
}

export default function Catalog({ query, setQuery, cat, setCat }) {
  const { version, mergeProducts, loading: storeLoading } = useStore()
  const { top, parentOf } = useCategoryTree()
  const [onlyOffer, setOnlyOffer] = useState(false)
  const [onlyStock, setOnlyStock] = useState(false)
  const [sort, setSort] = useState('default')
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [busy, setBusy] = useState(true)
  const [more, setMore] = useState(false)
  const [q, setQ] = useState(query)
  useEffect(() => { const t = setTimeout(() => setQ(query), 300); return () => clearTimeout(t) }, [query])

  const params = useMemo(() => ({ p_q: q?.trim() || null, p_cat: cat, p_offer: onlyOffer, p_stock: onlyStock, p_sort: sort }), [q, cat, onlyOffer, onlyStock, sort])
  const fetchPage = async (offset, limit) => {
    const { data, error } = await supabase.rpc('jg_catalog', { ...params, p_limit: limit, p_offset: offset })
    if (error) throw error
    mergeProducts(data.items)
    return data
  }

  // filtros nuevos → primera página
  const req = useRef(0)
  useEffect(() => {
    const id = ++req.current
    setBusy(true)
    fetchPage(0, PAGE).then((d) => { if (id === req.current) { setItems(d.items); setTotal(d.total) } })
      .catch(() => {}).finally(() => id === req.current && setBusy(false))
  }, [params]) // eslint-disable-line

  // cambió algún producto (venta, stock, precio) → se refresca lo que ya está a la vista, sin perder el "Ver más"
  const shown = useRef(0); shown.current = items.length
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const id = req.current
    ;(async () => {
      const want = Math.max(PAGE, shown.current); let all = []; let tot = 0
      for (let off = 0; off < want; off += 100) {
        const d = await fetchPage(off, Math.min(100, want - off)); all = all.concat(d.items); tot = d.total
        if (d.items.length < 100) break
      }
      if (id === req.current) { setItems(all); setTotal(tot) }
    })().catch(() => {})
  }, [version]) // eslint-disable-line

  const loadMore = async () => {
    setMore(true)
    try { const d = await fetchPage(items.length, PAGE); setItems((x) => x.concat(d.items)); setTotal(d.total) } catch { /* reintenta el usuario */ }
    setMore(false)
  }

  const activeTop = cat ? (parentOf(cat) || cat) : null
  const kids = top.find((c) => c.id === activeTop)?.kids || []
  const loading = busy || storeLoading

  return (
    <section id="catalogo" className="mx-auto max-w-7xl scroll-mt-28 px-4 pt-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.25em] text-accent2">Tienda</p>
          <h2 className="section-title">Catálogo</h2>
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar productos" className="input !w-auto !py-2 text-sm">
          <option value="default">Ordenar: recomendados</option>
          <option value="new">Más nuevos</option>
          <option value="price-asc">Menor precio</option>
          <option value="price-desc">Mayor precio</option>
        </select>
      </div>
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <button aria-pressed={!cat} onClick={() => setCat(null)} className={`chip shrink-0 ${!cat ? 'chip-on' : ''}`}>Todos</button>
        {top.map((c) => (
          <button key={c.id} aria-pressed={activeTop === c.id} onClick={() => setCat(c.id)} className={`chip shrink-0 ${activeTop === c.id ? 'chip-on' : ''}`}>{c.name}</button>
        ))}
      </div>
      {kids.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
          <button aria-pressed={cat === activeTop} onClick={() => setCat(activeTop)} className={`chip shrink-0 !py-1 ${cat === activeTop ? 'chip-on' : ''}`}>Todo {top.find((c) => c.id === activeTop)?.name}</button>
          {kids.map((k) => (
            <button key={k.id} aria-pressed={cat === k.id} onClick={() => setCat(k.id)} className={`chip shrink-0 !py-1 ${cat === k.id ? 'chip-on' : ''}`}>{k.name} <span className="text-muted">({k.n})</span></button>
          ))}
        </div>
      )}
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
        <span className="ml-auto text-muted" aria-live="polite">{loading ? 'Buscando…' : `${total.toLocaleString('es-UY')} producto${total !== 1 ? 's' : ''}`}</span>
      </div>
      {loading && !items.length ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="card aspect-[3/4] animate-pulse" />)}
        </div>
      ) : items.length ? (
        <>
          <div className={`grid grid-cols-2 gap-3 transition-opacity sm:gap-4 md:grid-cols-3 lg:grid-cols-4 ${loading ? 'opacity-50' : ''}`}>
            {items.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
          {items.length < total && (
            <div className="mt-8 flex flex-col items-center gap-2">
              <button onClick={loadMore} disabled={more} className="btn-ghost min-w-56 justify-center">{more ? 'Cargando…' : 'Ver más productos'}</button>
              <p className="text-xs text-muted">Viendo {items.length.toLocaleString('es-UY')} de {total.toLocaleString('es-UY')}</p>
            </div>
          )}
        </>
      ) : (
        <div className="card p-10 text-center text-muted">No encontramos productos con esos filtros. ¿Buscás algo puntual? <a href="#servicio-tecnico" className="text-accent underline">Pedilo por encargo</a>.</div>
      )}
    </section>
  )
}
