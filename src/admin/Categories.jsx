import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icons'

const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export default function Categories() {
  const { categories, products, loadCategories, toast } = useStore()
  const [name, setName] = useState('')
  const [editing, setEditing] = useState({})
  const add = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    const { error } = await supabase.from('categories').insert({ name: name.trim(), slug: slugify(name), sort_order: categories.length + 1 })
    if (error) return toast(error.message, 'err')
    setName(''); loadCategories(); toast('Categoría creada')
  }
  const rename = async (c) => {
    const n = editing[c.id]?.trim()
    if (!n || n === c.name) return setEditing({})
    const { error } = await supabase.from('categories').update({ name: n, slug: slugify(n) }).eq('id', c.id)
    if (error) toast(error.message, 'err'); else { loadCategories(); toast('Categoría actualizada') }
    setEditing({})
  }
  const del = async (c) => {
    const n = products.filter((p) => p.category_id === c.id).length
    if (!confirm(`¿Eliminar "${c.name}"?${n ? ` ${n} producto(s) quedarán sin categoría.` : ''}`)) return
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) toast(error.message, 'err'); else { loadCategories(); toast('Categoría eliminada') }
  }
  const move = async (i, d) => {
    const j = i + d
    if (j < 0 || j >= categories.length) return
    const a = categories[i], b = categories[j]
    await Promise.all([
      supabase.from('categories').update({ sort_order: j }).eq('id', a.id),
      supabase.from('categories').update({ sort_order: i }).eq('id', b.id),
    ])
    loadCategories()
  }
  return (
    <div className="max-w-2xl">
      <form onSubmit={add} className="mb-4 flex gap-2">
        <input className="input flex-1" placeholder="Nueva categoría" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary"><Icon.Plus className="h-4 w-4" /> Agregar</button>
      </form>
      <ul className="card divide-y divide-line">
        {categories.map((c, i) => (
          <li key={c.id} className="flex items-center gap-2 p-3">
            <div className="flex flex-col">
              <button onClick={() => move(i, -1)} className="text-muted hover:text-white"><Icon.Chevron className="h-4 w-4 rotate-180" /></button>
              <button onClick={() => move(i, 1)} className="text-muted hover:text-white"><Icon.Chevron className="h-4 w-4" /></button>
            </div>
            {editing[c.id] !== undefined
              ? <input autoFocus className="input flex-1 !py-1.5" value={editing[c.id]} onChange={(e) => setEditing({ [c.id]: e.target.value })} onBlur={() => rename(c)} onKeyDown={(e) => e.key === 'Enter' && rename(c)} />
              : <span className="flex-1">{c.name} <span className="text-xs text-muted">({products.filter((p) => p.category_id === c.id).length})</span></span>}
            <button onClick={() => setEditing({ [c.id]: c.name })} className="p-2 text-muted hover:text-white"><Icon.Edit className="h-4 w-4" /></button>
            <button onClick={() => del(c)} className="p-2 text-muted hover:text-red-400"><Icon.Trash className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
    </div>
  )
}
