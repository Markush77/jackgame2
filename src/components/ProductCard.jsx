import { thumb, fallback } from '../lib/img'
import { useStore } from '../lib/store'
import { fromPrice, priceInfo } from '../lib/format'
import PriceTag from './PriceTag'
import StockBadge from './StockBadge'
import { Icon } from './Icons'
import { NoImage } from './CategoryIcons'

export default function ProductCard({ p }) {
  const { openProduct, addToCart, categories } = useStore()
  const hasVariants = p.variants?.length > 0
  const info = hasVariants ? fromPrice(p) : priceInfo(p)
  const cat = categories.find((c) => c.id === p.category_id)
  const open = () => openProduct(p)
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:border-accent/50 hover:shadow-xl hover:shadow-accent/10">
      <a href={`/producto/${p.slug}`} onClick={(e) => { e.preventDefault(); open() }} className="relative block aspect-square overflow-hidden bg-base" aria-label={`Ver ${p.name}`} tabIndex={-1}>
        {p.images?.[0] ? (
          <img src={thumb(p.images[0])} onError={fallback(p.images[0])} alt={p.name} loading="lazy" decoding="async" width="480" height="480" className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${p.stock === 0 ? 'opacity-40 grayscale' : ''}`} />
        ) : <NoImage cat={cat} parent={categories.find((c) => c.id === cat?.parent_id)} className={p.stock === 0 ? 'opacity-40' : ''} />}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {info.onOffer && <span className="rounded-md bg-red-500 px-2 py-0.5 text-xs font-bold text-white">OFERTA -{info.pct}%</span>}
          {p.featured && <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-white">★ Destacado</span>}
        </div>
        <StockBadge stock={p.stock} className="absolute bottom-2 left-2" />
      </a>
      <div className="flex flex-1 flex-col p-4">
        {cat && <p className="text-[11px] font-semibold uppercase tracking-wider text-accent2">{cat.name}</p>}
        <h3 className="mt-1 line-clamp-2 font-semibold text-white"><a href={`/producto/${p.slug}`} onClick={(e) => { e.preventDefault(); open() }} className="hover:text-accent">{p.name}</a></h3>
        <div className="mt-auto pt-3"><PriceTag info={info} from={hasVariants} /></div>
        <button
          disabled={p.stock === 0}
          onClick={() => (hasVariants ? open() : addToCart(p, 1))}
          className="btn-primary mt-3 w-full text-sm"
        >
          {p.stock === 0 ? 'Sin stock' : hasVariants ? 'Elegir versión' : <><Icon.Cart className="h-4 w-4" /> Agregar</>}
        </button>
      </div>
    </article>
  )
}
