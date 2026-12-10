import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icons'

export default function Team() {
  const { toast, user } = useStore()
  const [list, setList] = useState([])
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('staff')
  const load = useCallback(async () => {
    const { data } = await supabase.from('admin_users').select('*').order('role').order('email')
    setList(data || [])
  }, [])
  useEffect(() => { load() }, [load])
  const add = async (e) => {
    e.preventDefault()
    const em = email.trim().toLowerCase()
    if (!em.includes('@')) return toast('Email inválido', 'err')
    const { error } = await supabase.from('admin_users').upsert({ email: em, role })
    if (error) return toast(error.message, 'err')
    setEmail(''); load(); toast('Miembro agregado')
  }
  const changeRole = async (m, r) => { const { error } = await supabase.from('admin_users').update({ role: r }).eq('email', m.email); if (error) toast(error.message, 'err'); load() }
  const del = async (m) => {
    if (!confirm(`¿Quitar acceso a ${m.email}?`)) return
    const { error } = await supabase.from('admin_users').delete().eq('email', m.email)
    if (error) toast(error.message, 'err'); else toast('Acceso quitado')
    load()
  }
  return (
    <div className="max-w-2xl">
      <form onSubmit={add} className="card mb-4 flex flex-wrap gap-2 p-4">
        <input className="input flex-1" type="email" placeholder="email@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <select className="input !w-auto" value={role} onChange={(e) => setRole(e.target.value)}><option value="staff">Empleado</option><option value="owner">Dueño</option></select>
        <button className="btn-primary"><Icon.Plus className="h-4 w-4" /> Agregar</button>
      </form>
      <ul className="card divide-y divide-line">
        {list.map((m) => (
          <li key={m.email} className="flex items-center gap-3 p-3">
            <span className="flex-1 truncate">{m.email} {m.email === user?.email?.toLowerCase() && <span className="text-xs text-muted">(vos)</span>}</span>
            <select value={m.role} onChange={(e) => changeRole(m, e.target.value)} className="input !w-auto !py-1.5 text-sm"><option value="staff">Empleado</option><option value="owner">Dueño</option></select>
            <button onClick={() => del(m)} className="p-2 text-muted hover:text-red-400"><Icon.Trash className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Los miembros ingresan con "Iniciar sesión con Google" usando ese mismo email. <b>Dueño</b>: acceso total. <b>Empleado</b>: pedidos, stock y productos (sin eliminar, sin apariencia/pagos ni equipo).</p>
    </div>
  )
}
