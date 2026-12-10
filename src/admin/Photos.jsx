import { useState } from 'react'
import { supabase, uploadFile } from '../lib/supabase'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icons'

export default function Photos() {
  const { photos, loadPhotos, toast } = useStore()
  const [busy, setBusy] = useState(false)
  const add = async (files) => {
    setBusy(true)
    try {
      for (const file of files) {
        const { url, path } = await uploadFile('jg-site', file, 'local', { photo: true })
        const { error } = await supabase.from('store_photos').insert({ url, path, sort_order: photos.length })
        if (error) throw error
      }
      toast('Fotos subidas ✔')
    } catch (e) { toast(e.message, 'err') }
    setBusy(false); loadPhotos()
  }
  const del = async (ph) => {
    if (!confirm('¿Eliminar esta foto?')) return
    const { error } = await supabase.from('store_photos').delete().eq('id', ph.id)
    if (error) return toast(error.message, 'err')
    if (ph.path) await supabase.storage.from('jg-site').remove([ph.path])
    loadPhotos()
  }
  const caption = async (ph, c) => { await supabase.from('store_photos').update({ caption: c }).eq('id', ph.id); loadPhotos() }
  return (
    <div>
      <p className="mb-4 text-sm text-muted">La sección "Nuestro local" aparece automáticamente en la tienda apenas haya al menos una foto. {photos.length === 0 && <b className="text-amber-300">Actualmente oculta.</b>}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {photos.map((ph) => (
          <div key={ph.id} className="card overflow-hidden">
            <img src={ph.url} alt="" className="aspect-square w-full object-cover" />
            <div className="flex gap-1 p-2">
              <input defaultValue={ph.caption || ''} onBlur={(e) => e.target.value !== (ph.caption || '') && caption(ph, e.target.value)} placeholder="Descripción" className="input !py-1 text-xs" />
              <button onClick={() => del(ph)} className="p-1.5 text-red-400"><Icon.Trash className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
        <label className="card grid aspect-square cursor-pointer place-items-center border-dashed text-muted hover:border-accent">
          <span className="text-center">{busy ? 'Subiendo…' : <><Icon.Upload className="mx-auto mb-1 h-6 w-6" />Subir fotos</>}</span>
          <input type="file" accept="image/*" multiple hidden onChange={(e) => add([...e.target.files])} />
        </label>
      </div>
    </div>
  )
}
