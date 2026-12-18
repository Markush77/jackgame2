import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icons'
import { CATEGORY_ICONS, categoryIcon } from '../components/CategoryIcons'

const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

function IconPicker({ c, onPick }) {
  const [open, setOpen] = useState(false)
  const I = categoryIcon(c)
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)} title="Cambiar ícono" aria-label={`Ícono de ${c.name}`}
        className="grid h-10 w-10 place-items-center rounded-full border border-line bg-base text-accent2 hover:border-accent"><I /></button>
      {open && (
        <div className="absolute left-0 top-12 z-20 grid w-72 grid-cols-6 gap-1 rounded-xl border border-line bg-panel p-2 shadow-2xl">
          {Object.entries(CATEGORY_ICONS).map(([k, { label, C }]) => (
            <button key={k} type="button" title={label} aria-label={label} onClick={() => { setOpen(false); onPick(k) }}
              className={`grid h-10 w-10 place-items-center rounded-lg hover:bg-line/60 ${c.icon === k ? 'bg-accent/20 text-accent2' : 'text-muted'}`}><C /></button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Categories() {
  const { categories, categoryCounts, loadCategories, toast } = useStore()
  const [name, setName] = useState('')
  const [parent, setParent] = useState('')
  const [editing, setEditing] = useState({})
  const tops = categories.filter((c) => !c.parent_id)
  const kidsOf = (id) => categories.filter((c) => c.parent_id === id)

  const upd = async (c, data, msg) => {
    const { error } = await supabase.from('categories').update(data).eq('id', c.id)
    if (error) toast(error.message, 'err'); else { loadCategories(); msg && toast(msg) }
  }
  const add = async (e) => {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    const pid = parent ? Number(parent) : null
    let slug = slugify(n)
    if (categories.some((c) => c.slug === slug)) slug = `${slug}-${Date.now().toString(36).slice(-4)}`
    const siblings = categories.filter((c) => (c.parent_id || null) === pid)
    const { error } = await supabase.from('categories').insert({ name: n, slug, parent_id: pid, sort_order: siblings.length + 1 })
    if (error) return toast(error.message, 'err')
    setName(''); loadCategories(); toast(pid ? 'Subcategoría creada' : 'Categoría creada')
  }
  const rename = async (c) => {
    const n = editing[c.id]?.trim()
    setEditing({})
    if (!n || n === c.name) return
    await upd(c, { name: n }, 'Categoría actualizada')
  }
  const del = async (c) => {
    const ids = [c.id]
    const { count } = await supabase.from('products').select('id', { count: 'exact', head: true }).in('category_id', ids)
    const kids = kidsOf(c.id).length
    const msg = [`¿Eliminar "${c.name}"?`]
    if (count) msg.push(`${count} producto(s) quedarán sin categoría.`)
    if (kids) msg.push(`Sus ${kids} subcategoría(s) pasan a ser categorías principales.`)
    if (!confirm(msg.join('\n\n'))) return
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) toast(error.message, 'err'); else { loadCategories(); toast('Categoría eliminada') }
  }
  const move = async (list, i, d) => {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const a = list[i], b = list[j]
    await Promise.all([
      supabase.from('categories').update({ sort_order: j }).eq('id', a.id),
      supabase.from('categories').update({ sort_order: i }).eq('id', b.id),
    ])
    loadCategories()
  }

  // función (no componente) para que el input de renombrar no pierda el foco al escribir
  const row = (c, list, i, sub) => {
    const n = (categoryCounts[c.id] || 0) + (sub ? 0 : kidsOf(c.id).reduce((a, k) => a + (categoryCounts[k.id] || 0), 0))
    return (
      <li key={c.id} className={`flex flex-wrap items-center gap-2 p-3 ${sub ? 'bg-base/40 pl-8 sm:pl-12' : ''}`}>
        <div className="flex flex-col">
          <button onClick={() => move(list, i, -1)} className="text-muted hover:text-white" aria-label="Subir"><Icon.Chevron className="h-4 w-4 rotate-180" /></button>
          <button onClick={() => move(list, i, 1)} className="text-muted hover:text-white" aria-label="Bajar"><Icon.Chevron className="h-4 w-4" /></button>
        </div>
        {!sub && <IconPicker c={c} onPick={(k) => upd(c, { icon: k }, 'Ícono actualizado')} />}
        {editing[c.id] !== undefined
          ? <input autoFocus className="input min-w-[140px] flex-1 !py-1.5" value={editing[c.id]} onChange={(e) => setEditing({ [c.id]: e.target.value })} onBlur={() => rename(c)} onKeyDown={(e) => e.key === 'Enter' && rename(c)} />
          : <span className="min-w-[140px] flex-1">{sub && <span className="text-muted">└ </span>}{c.name} <span className="text-xs text-muted">({n} visible{n !== 1 ? 's' : ''})</span></span>}
        <select value={c.parent_id || ''} onChange={(e) => upd(c, { parent_id: e.target.value ? Number(e.target.value) : null }, 'Categoría movida')}
          className="input !w-auto !py-1 text-xs" aria-label={`Ubicación de ${c.name}`} disabled={!sub && kidsOf(c.id).length > 0}
          title={!sub && kidsOf(c.id).length ? 'Tiene subcategorías: no se puede mover adentro de otra' : 'Mover'}>
          <option value="">Principal</option>
          {tops.filter((t) => t.id !== c.id).map((t) => <option key={t.id} value={t.id}>Dentro de {t.name}</option>)}
        </select>
        <button onClick={() => setEditing({ [c.id]: c.name })} className="p-2 text-muted hover:text-white" aria-label="Renombrar"><Icon.Edit className="h-4 w-4" /></button>
        <button onClick={() => del(c)} className="p-2 text-muted hover:text-red-400" aria-label="Eliminar"><Icon.Trash className="h-4 w-4" /></button>
      </li>
    )
  }

  return (
    <div className="max-w-3xl">
      <form onSubmit={add} className="mb-2 flex flex-wrap gap-2">
        <input className="input min-w-[180px] flex-1" placeholder={parent ? 'Nueva subcategoría' : 'Nueva categoría'} value={name} onChange={(e) => setName(e.target.value)} />
        <select value={parent} onChange={(e) => setParent(e.target.value)} className="input !w-auto" aria-label="Dónde crearla">
          <option value="">Como categoría principal</option>
          {tops.map((t) => <option key={t.id} value={t.id}>Dentro de {t.name}</option>)}
        </select>
        <button className="btn-primary"><Icon.Plus className="h-4 w-4" /> Agregar</button>
      </form>
      <p className="mb-4 text-xs text-muted">Las categorías principales aparecen con su ícono en la barra de arriba de la tienda (solo las que tienen productos visibles). Tocá el ícono para cambiarlo. Las subcategorías aparecen al elegir su categoría, por ejemplo Gaming → Consolas / Juegos / Joysticks.</p>
      <ul className="card divide-y divide-line">
        {tops.map((c, i) => [
          row(c, tops, i, false),
          ...kidsOf(c.id).map((k, j, arr) => row(k, arr, j, true)),
        ])}
      </ul>
    </div>
  )
}
