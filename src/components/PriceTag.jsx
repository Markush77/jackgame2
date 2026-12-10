import { money } from '../lib/format'

export default function PriceTag({ info, size = 'md', from = false }) {
  const big = size === 'lg'
  return (
    <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
      {info.onOffer && <span className={`price-strike text-muted ${big ? 'text-lg' : 'text-sm'}`}>{money(info.base)}</span>}
      <span className={`font-extrabold text-white ${big ? 'text-4xl' : 'text-xl'} ${info.onOffer ? 'inline-block origin-left animate-pop text-emerald-300' : ''}`}>
        {from && <span className="mr-1 text-xs font-semibold text-muted">desde</span>}{money(info.final)}
      </span>
      {info.onOffer && <span className="mb-1 rounded-md bg-red-500 px-1.5 py-0.5 text-[11px] font-bold text-white">-{info.pct}%</span>}
    </div>
  )
}
