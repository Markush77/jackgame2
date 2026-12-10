import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'

const fmt = (d) => new Date(d).toLocaleString('es-UY', { timeZone: 'America/Montevideo', dateStyle: 'medium', timeStyle: 'short' })

export default function Backups() {
  const { toast, loadProducts } = useStore()
  const [rows, setRows] = useState([])
  const [busy, setBusy] = useState(null)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('jg_backups').select('id, created_at, kind, created_by, counts').order('created_at', { ascending: false })
    if (error) toast(error.message, 'err'); else setRows(data)
  }, [toast])
  useEffect(() => { load() }, [load])

  const create = async () => {
    setBusy('new')
    const { error } = await supabase.rpc('jg_backup_now')
    setBusy(null)
    if (error) return toast(error.message, 'err')
    toast('Copia creada'); load()
  }
  const download = async (b) => {
    setBusy(b.id)
    const { data, error } = await supabase.from('jg_backups').select('data').eq('id', b.id).single()
    setBusy(null)
    if (error) return toast(error.message, 'err')
    const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `jackgame2-copia-${b.created_at.slice(0, 10)}-${b.id}.json`
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const restore = async (b) => {
    if (!confirm(`¿Recuperar los productos y categorías que se borraron después del ${fmt(b.created_at)}?\n\nNo se modifica nada de lo que existe ahora (ni stock, ni precios, ni pedidos): solo vuelven los que faltan.`)) return
    setBusy(b.id)
    const { data, error } = await supabase.rpc('jg_restore_deleted', { p_backup_id: b.id })
    setBusy(null)
    if (error) return toast(error.message, 'err')
    const r = data?.[0] || {}
    toast(r.products_restored || r.categories_restored ? `Recuperados: ${r.products_restored} productos y ${r.categories_restored} categorías` : 'No había nada borrado para recuperar')
    loadProducts()
  }

  return (
    <div className="space-y-4">
      <div className="card space-y-2 p-5 text-sm">
        <p className="font-bold text-white">Cómo funcionan las copias</p>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>Todos los <b className="text-white">domingos</b> se guarda una copia automática de productos, categorías, pedidos, devoluciones, equipo y configuración. Se conservan las <b className="text-white">últimas 12</b>.</li>
          <li><b className="text-white">Recuperar borrados</b> devuelve productos y categorías eliminados por error, sin tocar lo que existe ahora.</li>
          <li>Una vez por mes <b className="text-white">descargá una copia</b> y guardala en tu Google Drive o computadora: es tu respaldo si algún día falla el servidor. Contiene datos de clientes, así que no la compartas.</li>
        </ul>
        <button onClick={create} disabled={busy === 'new'} className="btn-primary mt-2">{busy === 'new' ? 'Creando…' : 'Crear copia ahora'}</button>
      </div>
      {!rows.length && <div className="card p-8 text-center text-muted">Todavía no hay copias.</div>}
      {rows.map((b) => (
        <div key={b.id} className="card flex flex-wrap items-center gap-3 p-4 text-sm">
          <div className="min-w-0 flex-1 basis-64">
            <p className="font-semibold text-white">{fmt(b.created_at)} <span className={`ml-1 rounded-md px-2 py-0.5 text-xs ${b.kind === 'auto' ? 'bg-sky-500/15 text-sky-300' : 'bg-violet-500/15 text-violet-300'}`}>{b.kind === 'auto' ? 'Automática' : 'Manual'}</span></p>
            <p className="text-xs text-muted">{b.counts?.products} productos · {b.counts?.categories} categorías · {b.counts?.orders} pedidos · {b.counts?.return_requests} solicitudes{b.created_by ? ` · por ${b.created_by}` : ''}</p>
          </div>
          <button onClick={() => download(b)} disabled={busy === b.id} className="btn-ghost !py-2 text-xs">Descargar</button>
          <button onClick={() => restore(b)} disabled={busy === b.id} className="btn-ghost !py-2 text-xs">Recuperar borrados</button>
        </div>
      ))}
    </div>
  )
}
