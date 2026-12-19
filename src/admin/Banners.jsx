import { useState } from 'react'
import { supabase, uploadFile } from '../lib/supabase'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icons'

// Carrusel de promociones/marcas + foto de fondo (marca de agua)
export default function Banners() {
  const { banners, loadBanners, photos, settings, setSettings, toast } = useStore()
  const [busy, setBusy] = useState(false)

  const add = async (files) => {
    setBusy(true)
    try {
      let order = banners.length
      for (const file of files) {
        const { url, path } = await uploadFile('jg-site', file, 'banners', { photo: true, max: 1920 })
        const { error } = await supabase.from('promo_banners').insert({ image_url: url, path, sort_order: order++ })
        if (error) throw error
      }
      toast('Banner subido ✔')
    } catch (e) { toast(e.message, 'err') }
    setBusy(false); loadBanners()
  }
  const patch = async (b, v) => {
    const { error } = await supabase.from('promo_banners').update(v).eq('id', b.id)
    if (error) toast(error.message, 'err')
    loadBanners()
  }
  const replace = async (b, file) => {
    if (!file) return
    setBusy(true)
    try {
      const { url, path } = await uploadFile('jg-site', file, 'banners', { photo: true, max: 1920 })
      await patch(b, { image_url: url, path })
      if (b.path) await supabase.storage.from('jg-site').remove([b.path])
      toast('Imagen cambiada ✔')
    } catch (e) { toast(e.message, 'err') }
    setBusy(false)
  }
  const del = async (b) => {
    if (!confirm('¿Eliminar este banner?')) return
    const { error } = await supabase.from('promo_banners').delete().eq('id', b.id)
    if (error) return toast(error.message, 'err')
    if (b.path) await supabase.storage.from('jg-site').remove([b.path])
    loadBanners()
  }
  const move = async (k, d) => {
    const a = banners[k], b = banners[k + d]
    if (!a || !b) return
    await supabase.from('promo_banners').update({ sort_order: k + d }).eq('id', a.id)
    await supabase.from('promo_banners').update({ sort_order: k }).eq('id', b.id)
    loadBanners()
  }

  const setBg = async (v) => {
    const { data, error } = await supabase.from('site_settings').update(v).eq('id', 1).select().single()
    if (error) return toast(error.message, 'err')
    setSettings(data); toast('Fondo actualizado ✔')
  }
  const uploadBg = async (file) => {
    if (!file) return
    setBusy(true)
    try { const { url } = await uploadFile('jg-site', file, 'fondo', { photo: true, max: 1920 }); await setBg({ bg_url: url }) } catch (e) { toast(e.message, 'err') }
    setBusy(false)
  }

  return (
    <div className="space-y-8">
      <section>
        <h3 className="font-bold text-white">Carrusel de promociones</h3>
        <p className="mb-4 mt-1 text-sm text-muted">Imágenes que van pasando solas arriba de la tienda (ofertas, marcas, horarios especiales). Tamaño ideal: <b>1920 × 600</b> (horizontal y ancha). Si no hay ninguna activa, el carrusel no se muestra.</p>
        <div className="space-y-3">
          {banners.map((b, k) => (
            <div key={b.id} className={`card flex flex-col gap-3 p-3 md:flex-row md:items-center ${b.active ? '' : 'opacity-60'}`}>
              <img src={b.image_url} alt="" className="aspect-[16/5] w-full rounded-lg object-cover md:w-72" />
              <div className="grid flex-1 gap-2">
                <input defaultValue={b.link || ''} onBlur={(e) => e.target.value !== (b.link || '') && patch(b, { link: e.target.value.trim() || null })} placeholder="Link al tocar (opcional): /producto/... o https://..." className="input !py-1.5 text-sm" />
                <input defaultValue={b.alt || ''} onBlur={(e) => e.target.value !== (b.alt || '') && patch(b, { alt: e.target.value.trim() || null })} placeholder="Texto descriptivo (opcional, ej: Ofertas de verano)" className="input !py-1.5 text-sm" />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button onClick={() => move(k, -1)} disabled={k === 0} className="btn-ghost !px-2.5 !py-1.5 text-sm" aria-label="Subir">↑</button>
                <button onClick={() => move(k, 1)} disabled={k === banners.length - 1} className="btn-ghost !px-2.5 !py-1.5 text-sm" aria-label="Bajar">↓</button>
                <button onClick={() => patch(b, { active: !b.active })} className="btn-ghost !px-2.5 !py-1.5 text-sm">{b.active ? 'Ocultar' : 'Mostrar'}</button>
                <label className="btn-ghost cursor-pointer !px-2.5 !py-1.5 text-sm">Cambiar<input type="file" accept="image/*" hidden onChange={(e) => replace(b, e.target.files[0])} /></label>
                <button onClick={() => del(b)} className="p-2 text-red-400" aria-label="Eliminar"><Icon.Trash className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
          <label className="card flex cursor-pointer items-center justify-center gap-2 border-dashed p-6 text-muted hover:border-accent">
            <Icon.Upload className="h-5 w-5" />{busy ? 'Subiendo…' : 'Subir banners'}
            <input type="file" accept="image/*" multiple hidden onChange={(e) => add([...e.target.files])} />
          </label>
        </div>
      </section>

      <section>
        <h3 className="font-bold text-white">Foto de fondo (marca de agua)</h3>
        <p className="mb-4 mt-1 text-sm text-muted">Una foto del local que se ve muy suave detrás de toda la tienda, en blanco y negro para no molestar la lectura.</p>
        <div className="flex flex-col gap-4 md:flex-row md:items-start">
          <div className="grid h-40 w-full place-items-center overflow-hidden rounded-xl border border-line bg-base md:w-72">
            {settings?.bg_url ? <img src={settings.bg_url} alt="" className="h-full w-full object-cover grayscale" style={{ opacity: Math.max(0.25, (settings.bg_opacity ?? 8) / 30) }} /> : <span className="text-xs text-muted">Sin fondo</span>}
          </div>
          <div className="grid flex-1 gap-3">
            <div className="flex flex-wrap gap-2">
              <label className="btn-ghost cursor-pointer text-sm"><Icon.Upload className="h-4 w-4" />Subir foto<input type="file" accept="image/*" hidden onChange={(e) => uploadBg(e.target.files[0])} /></label>
              {settings?.bg_url && <button onClick={() => setBg({ bg_url: null })} className="btn-ghost text-sm text-red-300">Quitar fondo</button>}
            </div>
            {photos.length > 0 && (
              <div>
                <p className="label">O elegí una de las fotos del local</p>
                <div className="flex flex-wrap gap-2">{photos.map((ph) => <button key={ph.id} onClick={() => setBg({ bg_url: ph.url })} className={`h-14 w-20 overflow-hidden rounded-lg border-2 ${settings?.bg_url === ph.url ? 'border-accent' : 'border-transparent'}`}><img src={ph.url} alt="" className="h-full w-full object-cover" /></button>)}</div>
              </div>
            )}
            {settings?.bg_url && (
              <label className="text-sm text-muted">Intensidad: <b className="text-white">{settings.bg_opacity ?? 8}%</b>
                <input type="range" min="2" max="30" defaultValue={settings.bg_opacity ?? 8} onMouseUp={(e) => setBg({ bg_opacity: Number(e.target.value) })} onTouchEnd={(e) => setBg({ bg_opacity: Number(e.target.value) })} onKeyUp={(e) => setBg({ bg_opacity: Number(e.target.value) })} className="mt-1 block w-full accent-[rgb(var(--accent))]" />
              </label>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
