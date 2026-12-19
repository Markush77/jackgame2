import { useCategoryTree } from './Catalog'
import { categoryIcon } from './CategoryIcons'

// Barra de categorías con íconos, arriba de todo: el cliente encuentra lo suyo sin bajar.
export default function CategoryBar({ cat, setCat }) {
  const { top, parentOf } = useCategoryTree()
  if (!top.length) return null
  const active = cat ? (parentOf(cat) || cat) : null
  const go = (id) => {
    setCat(id === active ? null : id)
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <nav aria-label="Categorías" className="border-b border-line/50 bg-panel/40">
      <ul className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 py-2 sm:[justify-content:safe_center] sm:gap-2 sm:px-4">
        {top.map((c) => {
          const I = categoryIcon(c)
          const on = active === c.id
          return (
            <li key={c.id} className="shrink-0">
              <button onClick={() => go(c.id)} aria-pressed={on}
                className={`flex w-[84px] flex-col items-center gap-1.5 rounded-xl px-1 py-2 text-center transition sm:w-[96px] ${on ? 'bg-accent/15 text-white' : 'text-muted hover:bg-line/40 hover:text-white'}`}>
                <span className={`grid h-11 w-11 place-items-center rounded-full border transition ${on ? 'border-accent bg-accent/20 text-accent2' : 'border-line bg-base text-accent2'}`}><I className="h-6 w-6" /></span>
                <span className="line-clamp-2 text-[11px] font-semibold leading-tight sm:text-xs">{c.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
