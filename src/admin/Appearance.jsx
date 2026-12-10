import { useEffect, useState } from 'react'
import { supabase, uploadFile } from '../lib/supabase'
import { useStore } from '../lib/store'
import { THEMES } from '../lib/themes'
import { Icon } from '../components/Icons'

export default function Appearance() {
  const { settings, setSettings, toast } = useStore()
  const [f, setF] = useState(settings || {})
  const [busy, setBusy] = useState('')
  useEffect(() => { if (settings) setF(settings) }, [settings])

  const update = async (data, msg) => {
    const { data: row, error } = await supabase.from('site_settings').update(data).eq('id', 1).select().single()
    if (error) { toast(error.message, 'err'); return false }
    setSettings(row); toast(msg || 'Guardado ✔'); return true
  }
  const upload = async (field, file) => {
    if (!file) return
    setBusy(field)
    try { const { url } = await uploadFile('jg-site', file, field); await update({ [field]: url }, 'Imagen actualizada') }
    catch (e) { toast(e.message, 'err') }
    setBusy('')
  }
  if (!settings) return null

  const ImgField = ({ field, label, hint }) => (
    <div className="card p-5">
      <p className="font-semibold text-white">{label}</p><p className="mb-3 text-xs text-muted">{hint}</p>
      <div className="flex flex-wrap items-center gap-3">
        {settings[field] ? <img src={settings[field]} alt="" className="h-24 max-w-[240px] rounded-lg border border-line bg-base object-contain" /> : <div className="grid h-24 w-40 place-items-center rounded-lg border border-dashed border-line text-xs text-muted">Sin imagen</div>}
        <div className="flex flex-col gap-2">
          <label className="btn-ghost cursor-pointer text-sm"><Icon.Upload className="h-4 w-4" />{busy === field ? 'Subiendo…' : 'Subir imagen'}<input type="file" accept="image/*" hidden onChange={(e) => upload(field, e.target.files[0])} /></label>
          {settings[field] && <button onClick={() => update({ [field]: null }, 'Imagen quitada')} className="text-xs text-red-300 hover:underline">Quitar (usar por defecto)</button>}
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-1 text-lg font-bold text-white">Temática estacional</h3>
        <p className="mb-3 text-sm text-muted">Un clic cambia la estética de toda la web en tiempo real para todos los visitantes.</p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {THEMES.map((t) => (
            <button key={t.id} onClick={() => update({ theme: t.id }, `Temática: ${t.name}`)} className={`card p-4 text-left transition hover:border-accent ${settings.theme === t.id ? '!border-accent ring-2 ring-accent/40' : ''}`}>
              <span className="text-3xl">{t.emoji}</span>
              <p className="mt-2 font-bold text-white">{t.name}</p><p className="text-xs text-muted">{t.desc}</p>
              {settings.theme === t.id && <p className="mt-2 text-xs font-bold text-accent">● Activa</p>}
            </button>
          ))}
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <ImgField field="logo_url" label="Logo" hint="PNG con fondo transparente recomendado. Si no hay logo se usa el logotipo tipográfico." />
        <ImgField field="banner_url" label="Banner promocional (portada)" hint="Imagen horizontal o cuadrada. Si no hay, se muestra un mosaico de productos." />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); update({ banner_title: f.banner_title, banner_subtitle: f.banner_subtitle, bank_info: f.bank_info, mercadopago_link: f.mercadopago_link }) }} className="card space-y-4 p-5">
        <div><label className="label">Título de portada</label><input className="input" value={f.banner_title || ''} onChange={(e) => setF({ ...f, banner_title: e.target.value })} /></div>
        <div><label className="label">Subtítulo de portada</label><textarea className="input" value={f.banner_subtitle || ''} onChange={(e) => setF({ ...f, banner_subtitle: e.target.value })} /></div>
        <div><label className="label">Datos bancarios para transferencias</label><textarea className="input min-h-[110px]" placeholder={'Banco: BROU\nCuenta: 000000000-00000\nTitular: ...'} value={f.bank_info || ''} onChange={(e) => setF({ ...f, bank_info: e.target.value })} /></div>
        <div><label className="label">Link de pago Mercado Pago (opcional)</label><input className="input" type="url" placeholder="https://mpago.la/..." value={f.mercadopago_link || ''} onChange={(e) => setF({ ...f, mercadopago_link: e.target.value })} /></div>
        <button className="btn-primary">Guardar cambios</button>
      </form>
    </div>
  )
}
