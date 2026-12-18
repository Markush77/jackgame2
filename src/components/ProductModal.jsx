import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { priceInfo, fromPrice, money } from '../lib/format'
import { waLink } from '../lib/whatsapp'
import Modal from './Modal'
import PriceTag from './PriceTag'
import StockBadge from './StockBadge'
import { Icon } from './Icons'
import { thumb, large, fallback } from '../lib/img'
import { trackProductView } from '../lib/track'
import { NoImage } from './CategoryIcons'

export default function ProductModal() {
  const { ui, setUi, products, categories, addToCart, inCartQty, closeProduct, toast } = useStore()
  const p = products.find((x) => x.id === ui.product)
  const [img, setImg] = useState(0)
  const [qty, setQty] = useState(1)
  const [variant, setVariant] = useState(null)
  useEffect(() => {
    if (!p) return
    trackProductView(p.id)
    const prev = document.title
    document.title = `${p.name} | Jack Game 2`
    return () => { document.title = prev }
  }, [p?.id]) // eslint-disable-line
  useEffect(() => { setImg(0); setQty(1); setVariant(p?.variants?.[0]?.name || null) }, [ui.product]) // eslint-disable-line

  const close = closeProduct
  if (!p) return null
  const images = p.images?.length ? p.images : []
  const hasVariants = p.variants?.length > 0
  const info = hasVariants && variant ? priceInfo(p, variant) : hasVariants ? fromPrice(p) : priceInfo(p)
  const inCart = inCartQty(p.id)
  const available = Math.max(0, p.stock - inCart)
  const cat = categories.find((c) => c.id === p.category_id)

  const add = () => { if (addToCart(p, qty, variant)) { close(); setUi((u) => ({ ...u, cart: true })) } }
  const link = `${window.location.origin}/producto/${p.slug}`
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: p.name, text: `${p.name} en Jack Game 2`, url: link }) } catch { /* cancelado */ } return }
    try { await navigator.clipboard.writeText(link); toast('Link copiado 🔗') } catch { window.prompt('Copiá el link:', link) }
  }

  return (
    <Modal open onClose={close} wide label={p.name}>
      <div className="grid md:grid-cols-2">
        <div className="bg-base p-3 sm:p-5">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-black/30">
            {images[img] ? <img src={large(images[img])} onError={fallback(images[img])} alt={p.name} className="h-full w-full object-contain" /> : <NoImage cat={cat} parent={categories.find((c) => c.id === cat?.parent_id)} />}
            {images.length > 1 && (
              <>
                <button onClick={() => setImg((img - 1 + images.length) % images.length)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 hover:bg-black/90" aria-label="Foto anterior"><Icon.Left /></button>
                <button onClick={() => setImg((img + 1) % images.length)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 hover:bg-black/90" aria-label="Foto siguiente"><Icon.Right /></button>
                <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs">{img + 1}/{images.length}</span>
              </>
            )}
          </div>
          <p className="mt-2 text-center text-[11px] text-muted">Imagen ilustrativa. Algunas piezas promocionales fueron creadas o retocadas con IA; el producto real puede variar en detalles de empaque.</p>
          {images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {images.map((src, i) => (
                <button key={src + i} onClick={() => setImg(i)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${i === img ? 'border-accent' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={thumb(src)} onError={fallback(src)} loading="lazy" alt={`${p.name}, foto ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col p-5 sm:p-7">
          {cat && <p className="text-xs font-bold uppercase tracking-wider text-accent2">{cat.name}</p>}
          <h2 className="mt-1 pr-8 text-2xl font-extrabold text-white">{p.name}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StockBadge stock={p.stock} />
            {p.stock > 3 && <span className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-300">En stock: {p.stock} unidades</span>}
            {inCart > 0 && <span className="text-xs text-muted">({inCart} ya en tu carrito)</span>}
          </div>
          <div className="mt-5"><PriceTag info={info} size="lg" /></div>
          {info.onOffer && <p className="mt-1 text-sm font-semibold text-emerald-300">¡Ahorrás {money(info.base - info.final)}!</p>}

          {hasVariants && (
            <div className="mt-5">
              <p className="label">Versión</p>
              <div className="grid grid-cols-2 gap-2">
                {p.variants.map((v) => {
                  const vi = priceInfo(p, v.name)
                  return (
                    <button key={v.name} onClick={() => setVariant(v.name)} className={`rounded-xl border p-3 text-left text-sm transition ${variant === v.name ? 'border-accent bg-accent/15' : 'border-line hover:border-accent/50'}`}>
                      <span className="block font-semibold text-white">{v.name}</span>
                      <span className="text-muted">{money(vi.final)}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-muted">{p.description}</p>

          <div className="mt-auto pt-6">
            {p.stock > 0 ? (
              <>
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex items-center rounded-xl border border-line">
                    <button onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} className="p-3 disabled:opacity-30" aria-label="Menos"><Icon.Minus className="h-4 w-4" /></button>
                    <span className="w-10 text-center font-bold">{qty}</span>
                    <button onClick={() => setQty(Math.min(available, qty + 1))} disabled={qty >= available} className="p-3 disabled:opacity-30" aria-label="Más"><Icon.Plus className="h-4 w-4" /></button>
                  </div>
                  <span className="text-xs text-muted">{available > 0 ? `Máximo ${available} disponible${available !== 1 ? 's' : ''}` : 'Ya tenés todo el stock en tu carrito'}</span>
                </div>
                <button onClick={add} disabled={available === 0 || qty > available || (hasVariants && !variant)} className="btn-primary w-full py-3 text-base">
                  <Icon.Cart className="h-5 w-5" /> Agregar al carrito · {money(info.final * qty)}
                </button>
              </>
            ) : (
              <button disabled className="btn w-full bg-zinc-700 py-3 text-base text-zinc-300">Sin stock</button>
            )}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <a href={waLink(`¡Hola! Quiero consultar por: ${p.name}${variant ? ` (${variant})` : ''}\n${link}`)} target="_blank" rel="noreferrer" className="btn-ghost text-sm"><Icon.WhatsApp className="h-4 w-4 text-[#25D366]" /> Consultar</a>
              <button onClick={share} className="btn-ghost text-sm"><Icon.Share className="h-4 w-4" /> Compartir</button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
