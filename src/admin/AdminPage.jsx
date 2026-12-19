import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icons'
import Dashboard from './Dashboard'
import Orders from './Orders'
import Products from './Products'
import Categories from './Categories'
import Appearance from './Appearance'
import Photos from './Photos'
import Banners from './Banners'
import Team from './Team'
import Requests from './Requests'
import Backups from './Backups'
import Stats from './Stats'

const TABS = [
  { id: 'dashboard', label: 'Resumen', owner: true, C: Dashboard },
  { id: 'stats', label: 'Estadísticas', owner: true, C: Stats },
  { id: 'orders', label: 'Pedidos', C: Orders },
  { id: 'products', label: 'Productos', C: Products },
  { id: 'requests', label: 'Devoluciones', C: Requests },
  { id: 'categories', label: 'Categorías', owner: true, C: Categories },
  { id: 'appearance', label: 'Apariencia y envíos', owner: true, C: Appearance },
  { id: 'banners', label: 'Banners y fondo', owner: true, C: Banners },
  { id: 'photos', label: 'Fotos del local', owner: true, C: Photos },
  { id: 'team', label: 'Equipo', owner: true, C: Team },
  { id: 'backups', label: 'Copias de seguridad', owner: true, C: Backups },
]

export default function AdminPage() {
  const { user, authReady, role, isOwner, signIn } = useStore()
  const tabs = TABS.filter((t) => !t.owner || isOwner)
  const [tab, setTab] = useState(null)
  const current = tabs.find((t) => t.id === tab) || tabs[0]

  if (!authReady) return <p className="p-10 text-center text-muted">Cargando…</p>
  if (!user) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <Icon.Shield className="mx-auto h-12 w-12 text-accent" />
        <h1 className="mt-4 text-2xl font-extrabold text-white">Panel de administración</h1>
        <p className="mt-2 text-muted">Ingresá con la cuenta de Google autorizada.</p>
        <button onClick={signIn} className="btn-primary mt-6"><Icon.Google className="h-5 w-5" /> Iniciar sesión con Google</button>
      </main>
    )
  }
  if (!role) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-white">Acceso restringido</h1>
        <p className="mt-2 text-muted">La cuenta <b className="text-white">{user.email}</b> no tiene permisos de administración. Pedile a un dueño que te agregue en la sección Equipo.</p>
        <Link to="/" className="btn-ghost mt-6">Volver a la tienda</Link>
      </main>
    )
  }
  const C = current.C
  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Panel Admin</h1>
          <p className="text-sm text-muted">{user.email} · <span className={`font-semibold ${isOwner ? 'text-amber-300' : 'text-accent2'}`}>{isOwner ? 'Dueño (acceso total)' : 'Empleado (acceso operativo)'}</span></p>
        </div>
        <Link to="/" className="btn-ghost text-sm"><Icon.Left className="h-4 w-4" /> Ver tienda</Link>
      </div>
      <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4">
        {tabs.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={`chip shrink-0 ${current.id === t.id ? 'chip-on' : ''}`}>{t.label}</button>)}
      </div>
      <C />
    </main>
  )
}
