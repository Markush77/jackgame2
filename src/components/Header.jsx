import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import Logo from './Logo'
import OpenBadge from './OpenBadge'
import { Icon } from './Icons'
import { THEME_BANNER } from '../lib/themes'

function UserMenu() {
  const { user, signIn, signOut, isStaff, setUi } = useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('click', h); return () => document.removeEventListener('click', h)
  }, [])
  if (!user) {
    return (
      <button onClick={signIn} className="btn-ghost !px-3 !py-2 text-sm" aria-label="Iniciar sesión con Google">
        <Icon.Google className="h-4 w-4" /> <span className="hidden sm:inline">Ingresar</span>
      </button>
    )
  }
  const name = user.user_metadata?.full_name || user.email
  const avatar = user.user_metadata?.avatar_url
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Menú de usuario" className="flex items-center gap-2 rounded-xl border border-line bg-panel px-2 py-1.5 hover:border-accent/60">
        {avatar ? <img src={avatar} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full" /> : <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-sm font-bold">{name[0]}</span>}
        <span className="hidden max-w-[110px] truncate text-sm font-medium lg:inline">{name.split(' ')[0]}</span>
        <Icon.Chevron className="h-4 w-4 text-muted" />
      </button>
      {open && (
        <div className="card absolute right-0 z-50 mt-2 w-60 animate-fadeIn overflow-hidden p-1 shadow-2xl">
          <div className="border-b border-line px-3 py-2">
            <p className="truncate text-sm font-semibold text-white">{name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <button onClick={() => { setUi((u) => ({ ...u, orders: true })); setOpen(false) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-white/5">
            <Icon.Box className="h-4 w-4" /> Mis Pedidos
          </button>
          <button onClick={() => { setUi((u) => ({ ...u, mydata: true })); setOpen(false) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-white/5">
            <Icon.Shield className="h-4 w-4" /> Mis datos y privacidad
          </button>
          {isStaff && (
            <Link to="/admin" onClick={() => setOpen(false)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-white/5">
              <Icon.Shield className="h-4 w-4" /> Panel Admin
            </Link>
          )}
          <button onClick={() => { signOut(); setOpen(false) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-300 hover:bg-white/5">
            <Icon.Logout className="h-4 w-4" /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  )
}

export default function Header({ query, setQuery }) {
  const { totals, setUi, settings } = useStore()
  const ribbon = THEME_BANNER[settings?.theme]?.ribbon
  const onSearch = (v) => {
    setQuery(v)
    if (v && window.scrollY < 300) document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-base/85 backdrop-blur-xl">
      {ribbon && (
        <div className="overflow-hidden bg-gradient-to-r from-accent to-accent2 py-1 text-xs font-bold text-white">
          <div className="marquee flex w-max gap-16 whitespace-nowrap">
            {Array.from({ length: 6 }).map((_, i) => <span key={i}>{ribbon}</span>)}
          </div>
        </div>
      )}
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Link to="/" onClick={() => setQuery('')} className="shrink-0"><Logo /></Link>
        <div className="hidden md:block"><OpenBadge compact /></div>
        <div className="relative mx-auto hidden w-full max-w-md sm:block">
          <Icon.Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => onSearch(e.target.value)} placeholder="Buscar productos, consolas, juegos…" aria-label="Buscar productos" className="input !py-2 pl-9" type="search" />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <UserMenu />
          <button onClick={() => setUi((u) => ({ ...u, cart: true }))} className="relative rounded-xl border border-line bg-panel p-2.5 hover:border-accent/60" aria-label="Abrir carrito">
            <Icon.Cart className="h-5 w-5" />
            {totals.count > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">{totals.count}</span>}
          </button>
        </div>
      </div>
      <div className="flex items-center gap-2 px-4 pb-3 sm:hidden">
        <div className="relative flex-1">
          <Icon.Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => onSearch(e.target.value)} placeholder="Buscar…" aria-label="Buscar productos" className="input !py-2 pl-9" type="search" />
        </div>
        <OpenBadge compact />
      </div>
    </header>
  )
}
