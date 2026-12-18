import { useEffect, useRef, useState } from 'react'
import { supabase, uploadFile } from '../lib/supabase'
import { useStore } from '../lib/store'
import { money, fromPrice } from '../lib/format'
import Modal from '../components/Modal'
import { Icon } from '../components/Icons'
import { NoImage } from '../components/CategoryIcons'

const EMPTY = { name: '', description: '', category_id: '', price: '', offer_active: false, offer_price: '', stock: 0, images: [], variants: [], featured: false, active: true, sort_order: 0 }

function Toggle({ on, onChange, label }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex items-center gap-2 text-sm" title={label}>
      <span className={`relative h-5 w-9 rounded-full transition ${on ? 'bg-accent' : 'bg-line'}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${on ? 'left-[18px]' : 'left-0.5'}`} /></span>
      {label && <span className="text-muted">{label}</span>}
    </button>
  )
}

function ProductForm({ initial, onClose }) {
  const { categories, toast, loadProducts } = useStore()
  const [f, setF] = useState(() => ({ ...EMPTY, ...initial, category_id: initial?.category_id ?? '', offer_price: initial?.offer_price ?? '' }))
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))

  const onFiles = async (files) => {
    setUploading(true)
    try {
      const urls = []
      for (const file of files) urls.push((await uploadFile('jg-products', file, 'products', { photo: true })).url)
      set('images', [...f.images, ...urls])
    } catch (e) { toast('Error al subir: ' + e.message, 'err') }
    setUploading(false)
  }
  const removeImg = async (url) => {
    set('images', f.images.filter((u) => u !== url))
  }
  const moveImg = (i, d) => {
    const a = [...f.images]; const j = i + d
    if (j < 0 || j >= a.length) return
    ;[a[i], a[j]] = [a[j], a[i]]; set('images', a)
  }

  const save = async (e) => {
    e.preventDefault()
    const variants = f.variants.filter((v) => v.name?.trim()).map((v) => ({ name: v.name.trim(), price: Number(v.price) || 0, ...(v.offer_price !== '' && v.offer_price != null ? { offer_price: Number(v.offer_price) } : {}) }))
    const payload = {
      name: f.name.trim(), description: f.description, category_id: f.category_id ? Number(f.category_id) : null,
      price: variants.length ? Math.min(...variants.map((v) => v.price)) : Number(f.price) || 0,
      offer_active: f.offer_active, offer_price: f.offer_price === '' ? null : Number(f.offer_price),
      stock: Math.max(0, parseInt(f.stock) || 0), images: f.images, variants, featured: f.featured, active: f.active, sort_order: Number(f.sort_order) || 0,
    }
    if (payload.offer_active && !variants.length && (payload.offer_price === null || payload.offer_price >= payload.price)) return toast('El precio de oferta debe ser menor al precio normal', 'err')
    setBusy(true)
    const { error } = initial?.id
      ? await supabase.from('products').update(payload).eq('id', initial.id)
      : await supabase.from('products').insert(payload)
    setBusy(false)
    if (error) return toast(error.message, 'err')
    toast('Producto guardado ✔'); loadProducts(); onClose()
  }

  return (
    <form onSubmit={save} className="space-y-4 p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label">Título *</label><input className="input" required value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div className="sm:col-span-2"><label className="label">Descripción</label><textarea className="input min-h-[90px]" value={f.description} onChange={(e) => set('description', e.target.value)} /></div>
        <div><label className="label">Categoría</label>
          <select className="input" value={f.category_id} onChange={(e) => set('category_id', e.target.value)}>
            <option value="">Sin categoría</option>{categories.filter((c) => !c.parent_id).map((c) => [
              <option key={c.id} value={c.id}>{c.name}</option>,
              ...categories.filter((k) => k.parent_id === c.id).map((k) => <option key={k.id} value={k.id}>   └ {k.name}</option>),
            ])}
          </select></div>
        <div><label className="label">Stock *</label><input type="number" min="0" className="input" value={f.stock} onChange={(e) => set('stock', e.target.value)} /></div>
        {!f.variants.length && <div><label className="label">Precio normal ($U) *</label><input type="number" min="0" step="1" className="input" required value={f.price} onChange={(e) => set('price', e.target.value)} /></div>}
        <div><label className="label">Orden (menor = primero)</label><input type="number" className="input" value={f.sort_order} onChange={(e) => set('sort_order', e.target.value)} /></div>
      </div>

      <div className="flex flex-wrap gap-5 rounded-xl border border-line p-3">
        <Toggle on={f.featured} onChange={(v) => set('featured', v)} label="Producto destacado" />
        <Toggle on={f.offer_active} onChange={(v) => set('offer_active', v)} label="Activar oferta" />
        <Toggle on={f.active} onChange={(v) => set('active', v)} label="Visible en tienda" />
      </div>
      {f.offer_active && !f.variants.length && (
        <div><label className="label">Precio de oferta ($U)</label><input type="number" min="0" className="input" value={f.offer_price} onChange={(e) => set('offer_price', e.target.value)} /></div>
      )}

      <div>
        <div className="flex items-center justify-between"><p className="label">Versiones / variantes (opcional)</p>
          <button type="button" onClick={() => set('variants', [...f.variants, { name: '', price: '', offer_price: '' }])} className="text-xs font-semibold text-accent">+ Agregar versión</button></div>
        {f.variants.map((v, i) => (
          <div key={i} className="mb-2 grid grid-cols-[1fr_90px_90px_auto] gap-2">
            <input className="input !py-2" placeholder="Nombre (ej: Standard · Primario)" value={v.name} onChange={(e) => set('variants', f.variants.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <input className="input !py-2" type="number" placeholder="Precio" value={v.price} onChange={(e) => set('variants', f.variants.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
            <input className="input !py-2" type="number" placeholder="Oferta" disabled={!f.offer_active} value={v.offer_price ?? ''} onChange={(e) => set('variants', f.variants.map((x, j) => (j === i ? { ...x, offer_price: e.target.value } : x)))} />
            <button type="button" onClick={() => set('variants', f.variants.filter((_, j) => j !== i))} className="p-2 text-red-400"><Icon.Trash className="h-4 w-4" /></button>
          </div>
        ))}
        {f.variants.length > 0 && <p className="text-xs text-muted">Las versiones comparten el stock del producto. Activá "oferta" para cargar precio de oferta por versión.</p>}
      </div>

      <div>
        <p className="label">Fotos (la primera es la portada)</p>
        <div className="flex flex-wrap gap-2">
          {f.images.map((url, i) => (
            <div key={url + i} className="group relative h-24 w-24 overflow-hidden rounded-lg border border-line">
              <img src={url} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/70 p-1 opacity-0 transition group-hover:opacity-100">
                <button type="button" onClick={() => moveImg(i, -1)} className="p-0.5"><Icon.Left className="h-4 w-4" /></button>
                <button type="button" onClick={() => removeImg(url)} className="p-0.5 text-red-400"><Icon.Trash className="h-4 w-4" /></button>
                <button type="button" onClick={() => moveImg(i, 1)} className="p-0.5"><Icon.Right className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
          <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line text-muted hover:border-accent">
            {uploading ? '…' : <Icon.Upload />}
            <input type="file" accept="image/*" multiple hidden onChange={(e) => onFiles([...e.target.files])} />
          </label>
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancelar</button>
        <button disabled={busy || uploading} className="btn-primary flex-1">{busy ? 'Guardando…' : 'Guardar producto'}</button>
      </div>
    </form>
  )
}

const PAGE = 50
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export default function Products() {
  const { categories, isOwner, toast, loadProducts, version, mergeProducts } = useStore()
  const [edit, setEdit] = useState(null)
  const [q, setQ] = useState('')
  const [fcat, setFcat] = useState('')
  const [fview, setFview] = useState('') // '' | 'hidden' | 'low' | 'out' | 'featured'
  const [page, setPage] = useState(0)
  const [list, setList] = useState([])
  const [total, setTotal] = useState(0)
  const [busy, setBusy] = useState(true)
  const [stockDraft, setStockDraft] = useState({})

  useEffect(() => { setPage(0) }, [q, fcat, fview])
  const req = useRef(0)
  useEffect(() => {
    const id = ++req.current
    const t = setTimeout(async () => {
      setBusy(true)
      let qb = supabase.from('products').select('*', { count: 'exact' })
      for (const w of norm(q).split(/\s+/).filter(Boolean).slice(0, 6)) qb = qb.ilike('search_text', `%${w.replace(/[%_,()]/g, '')}%`)
      if (fcat) {
        const ids = [Number(fcat), ...categories.filter((c) => c.parent_id === Number(fcat)).map((c) => c.id)]
        qb = qb.in('category_id', ids)
      }
      if (fview === 'hidden') qb = qb.eq('active', false)
      if (fview === 'low') qb = qb.gt('stock', 0).lte('stock', 3)
      if (fview === 'out') qb = qb.eq('stock', 0)
      if (fview === 'featured') qb = qb.eq('featured', true)
      const { data, count, error } = await qb.order('sort_order').order('id').range(page * PAGE, page * PAGE + PAGE - 1)
      if (id !== req.current) return
      if (error) toast(error.message, 'err')
      setList(data || []); setTotal(count || 0); setBusy(false); mergeProducts(data)
    }, 250)
    return () => clearTimeout(t)
  }, [q, fcat, fview, page, version, categories]) // eslint-disable-line
  const pages = Math.max(1, Math.ceil(total / PAGE))

  const patch = async (p, data, msg) => {
    const { error } = await supabase.from('products').update(data).eq('id', p.id)
    if (error) toast(error.message, 'err'); else { msg && toast(msg); loadProducts() }
  }
  const saveStock = async (p) => {
    const v = stockDraft[p.id]
    if (v === undefined || Number(v) === p.stock) return
    await patch(p, { stock: Math.max(0, parseInt(v) || 0) }, `Stock de "${p.name}" actualizado`)
    setStockDraft((d) => { const n = { ...d }; delete n[p.id]; return n })
  }
  const del = async (p) => {
    if (!confirm(`¿Eliminar "${p.name}"?\n\nSi es algo temporal, mejor apagá "Visible". Si lo borrás por error, se puede recuperar desde "Copias de seguridad" (si estaba en la última copia).`)) return
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (error) return toast(error.message, 'err')
    // Las fotos se conservan: las usan los pedidos anteriores y permiten recuperar el producto
    toast('Producto eliminado'); loadProducts()
  }
  const Pager = () => pages > 1 && (
    <div className="flex items-center justify-center gap-2 p-3 text-sm">
      <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-ghost !px-3 !py-1.5 disabled:opacity-40"><Icon.Left className="h-4 w-4" /></button>
      <span className="text-muted">Página {page + 1} de {pages}</span>
      <button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="btn-ghost !px-3 !py-1.5 disabled:opacity-40"><Icon.Right className="h-4 w-4" /></button>
    </div>
  )

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, descripción o categoría" className="input !w-auto min-w-[220px] flex-1 !py-2" />
        <button onClick={() => setEdit({})} className="btn-primary"><Icon.Plus className="h-4 w-4" /> Nuevo producto</button>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <select value={fcat} onChange={(e) => setFcat(e.target.value)} className="input !w-auto !py-1.5" aria-label="Filtrar por categoría">
          <option value="">Todas las categorías</option>
          {categories.filter((c) => !c.parent_id).map((c) => [
            <option key={c.id} value={c.id}>{c.name}</option>,
            ...categories.filter((k) => k.parent_id === c.id).map((k) => <option key={k.id} value={k.id}>   └ {k.name}</option>),
          ])}
        </select>
        {[['', 'Todos'], ['low', 'Stock bajo'], ['out', 'Sin stock'], ['hidden', 'Ocultos'], ['featured', 'Destacados']].map(([v, l]) => (
          <button key={v} onClick={() => setFview(v)} aria-pressed={fview === v} className={`chip !py-1 ${fview === v ? 'chip-on' : ''}`}>{l}</button>
        ))}
        <span className="ml-auto text-muted">{busy ? 'Buscando…' : `${total.toLocaleString('es-UY')} producto${total !== 1 ? 's' : ''}`}</span>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
            <tr><th className="p-3">Producto</th><th className="p-3">Precio</th><th className="p-3">Stock</th><th className="p-3">Destacado</th><th className="p-3">Oferta</th><th className="p-3">Visible</th><th className="p-3 text-right">Acciones</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((p) => {
              const info = fromPrice(p)
              return (
                <tr key={p.id} className={p.active ? '' : 'opacity-50'}>
                  <td className="p-3"><div className="flex items-center gap-3">{p.images?.[0] ? <img src={p.images[0]} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-base" title="Sin foto"><NoImage cat={categories.find((c) => c.id === p.category_id)} iconClass="h-5 w-5" /></div>}<div><p className="font-semibold text-white">{p.name}</p><p className="text-xs text-muted">{categories.find((c) => c.id === p.category_id)?.name || '—'}{p.variants?.length ? ` · ${p.variants.length} versiones` : ''}</p></div></div></td>
                  <td className="p-3">{info.onOffer ? <><span className="price-strike text-xs text-muted">{money(info.base)}</span> <b className="text-emerald-300">{money(info.final)}</b></> : money(info.final)}</td>
                  <td className="p-3">
                    <input type="number" min="0" value={stockDraft[p.id] ?? p.stock} onChange={(e) => setStockDraft({ ...stockDraft, [p.id]: e.target.value })} onBlur={() => saveStock(p)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                      className={`w-20 rounded-lg border bg-base px-2 py-1 ${p.stock === 0 ? 'border-red-500/60' : p.stock <= 3 ? 'border-amber-500/60' : 'border-line'}`} />
                  </td>
                  <td className="p-3"><Toggle on={p.featured} onChange={(v) => patch(p, { featured: v })} /></td>
                  <td className="p-3"><Toggle on={p.offer_active} onChange={(v) => { if (v && !p.variants?.length && (p.offer_price == null || Number(p.offer_price) >= Number(p.price))) { setEdit({ ...p, offer_active: true }); return } patch(p, { offer_active: v }) }} /></td>
                  <td className="p-3"><Toggle on={p.active} onChange={(v) => patch(p, { active: v })} /></td>
                  <td className="p-3 text-right">
                    <button onClick={() => setEdit(p)} className="p-2 text-muted hover:text-white" title="Editar"><Icon.Edit className="h-4 w-4" /></button>
                    {isOwner && <button onClick={() => del(p)} className="p-2 text-muted hover:text-red-400" title="Eliminar"><Icon.Trash className="h-4 w-4" /></button>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!busy && !list.length && <p className="p-8 text-center text-muted">No hay productos con esos filtros.</p>}
        <Pager />
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Editar producto' : 'Nuevo producto'}>
        {edit && <ProductForm key={edit.id || 'new'} initial={edit} onClose={() => setEdit(null)} />}
      </Modal>
    </div>
  )
}
