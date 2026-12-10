export default function StockBadge({ stock, className = '' }) {
  if (stock === 0) return <span className={`rounded-md border border-red-500/40 bg-zinc-800/90 px-2 py-0.5 text-xs font-bold text-red-300 ${className}`}>Sin stock</span>
  if (stock <= 3) return <span className={`rounded-md bg-amber-500 px-2 py-0.5 text-xs font-bold text-black ${className}`}>¡Últimas unidades! Quedan {stock}</span>
  return null
}
