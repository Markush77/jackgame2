import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'

const KIND = { withdrawal: 'Arrepentimiento', return: 'Devolución / cambio', warranty: 'Garantía' }
const ST = { new: ['Nueva', 'bg-amber-500/15 text-amber-300'], in_progress: ['En curso', 'bg-blue-500/15 text-blue-300'], resolved: ['Resuelta', 'bg-emerald-500/15 text-emerald-300'], rejected: ['Rechazada', 'bg-red-500/15 text-red-300'] }

export default function Requests() {
  const { toast } = useStore()
  const [rows, setRows] = useState([])
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('return_requests').select('*').order('created_at', { ascending: false }).limit(200)
    if (error) toast(error.message, 'err'); else setRows(data)
  }, [toast])
  useEffect(() => {
    load()
    const ch = supabase.channel('jg-returns').on('postgres_changes', { event: '*', schema: 'public', table: 'return_requests' }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [load])
  const setStatus = async (id, status) => {
    const { error } = await supabase.from('return_requests').update({ status }).eq('id', id)
    if (error) toast(error.message, 'err'); else { toast('Estado actualizado'); load() }
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Solicitudes enviadas desde el "Botón de arrepentimiento". Por ley, el cliente tiene 5 días hábiles desde la entrega para arrepentirse de una compra a distancia; respondé por WhatsApp o email.</p>
      {!rows.length && <div className="card p-8 text-center text-muted">No hay solicitudes.</div>}
      {rows.map((r) => (
        <div key={r.id} className="card space-y-2 p-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-white">{KIND[r.kind] || r.kind}</span>
            {r.order_number && <span className="text-muted">Pedido #{r.order_number}</span>}
            <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${ST[r.status]?.[1] || ''}`}>{ST[r.status]?.[0] || r.status}</span>
            <span className="ml-auto text-xs text-muted">{new Date(r.created_at).toLocaleString('es-UY')}</span>
          </div>
          <p><b className="text-white">{r.name}</b> · {r.contact}</p>
          {r.message && <p className="whitespace-pre-wrap text-muted">{r.message}</p>}
          <div className="flex flex-wrap gap-2">
            {Object.entries(ST).map(([k, [l]]) => (
              <button key={k} disabled={r.status === k} onClick={() => setStatus(r.id, k)} className={`chip ${r.status === k ? 'chip-on' : ''}`}>{l}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
