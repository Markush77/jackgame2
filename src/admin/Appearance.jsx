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
    try { const { url } = await uploadFile('jg-site', file, field, field === 'banner_url' ? { photo: true, max: 1920 } : {}); await update({ [field]: url }, 'Imagen actualizada') }
    catch (e) { toast(e.message, 'err') }
    setBusy('')
  }
  if (!settings) return null

  const ImgField = ({ field, label, hint, children }) => (
    <div className="card p-5">
      <p className="font-semibold text-white">{label}</p><p className="mb-3 text-xs text-muted">{hint}</p>
      <div className="flex flex-wrap items-center gap-3">
        {settings[field] ? <img src={settings[field]} alt="" className="h-24 max-w-[240px] rounded-lg border border-line bg-base object-contain" /> : <div className="grid h-24 w-40 place-items-center rounded-lg border border-dashed border-line text-xs text-muted">Sin imagen</div>}
        <div className="flex flex-col gap-2">
          <label className="btn-ghost cursor-pointer text-sm"><Icon.Upload className="h-4 w-4" />{busy === field ? 'Subiendo…' : 'Subir imagen'}<input type="file" accept="image/*" hidden onChange={(e) => upload(field, e.target.files[0])} /></label>
          {settings[field] && <button onClick={() => update({ [field]: null }, 'Imagen quitada')} className="text-xs text-red-300 hover:underline">Quitar (usar por defecto)</button>}
        </div>
      </div>
      {children}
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
        <ImgField field="banner_url" label="Imagen de la portada" hint="Foto horizontal y ancha (ideal 1920 × 800).">
          {settings.banner_url && (
            <div className="mt-4 space-y-2 text-sm">
              <label className="flex cursor-pointer items-start gap-2">
                <input type="radio" name="banner_mode" className="mt-1 accent-[rgb(var(--accent))]" checked={!settings.banner_full} onChange={() => update({ banner_full: false }, 'Portada: foto de fondo')} />
                <span><b className="text-white">Foto de fondo</b><span className="block text-xs text-muted">Para fotos sin texto (el local, productos). Se oscurece y encima van el título y los botones de la web.</span></span>
              </label>
              <label className="flex cursor-pointer items-start gap-2">
                <input type="radio" name="banner_mode" className="mt-1 accent-[rgb(var(--accent))]" checked={!!settings.banner_full} onChange={() => update({ banner_full: true }, 'Portada: banner completo')} />
                <span><b className="text-white">Banner completo</b><span className="block text-xs text-muted">Para diseños que ya traen su propio texto. Se muestra entero, sin nada encima, y al tocarlo abre el catálogo.</span></span>
              </label>
            </div>
          )}
        </ImgField>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); update({ banner_title: f.banner_title, banner_subtitle: f.banner_subtitle }) }} className="card space-y-4 p-5">
        <h3 className="font-bold text-white">Textos de portada</h3>
        <div><label className="label">Título</label><input className="input" value={f.banner_title || ''} onChange={(e) => setF({ ...f, banner_title: e.target.value })} /></div>
        <div><label className="label">Subtítulo</label><textarea className="input" value={f.banner_subtitle || ''} onChange={(e) => setF({ ...f, banner_subtitle: e.target.value })} /></div>
        <button className="btn-primary">Guardar textos</button>
      </form>
      <form onSubmit={(e) => { e.preventDefault(); update({ shipping_local_cost: Number(f.shipping_local_cost) || 0, shipping_interior_cost: Number(f.shipping_interior_cost) || 0, cash_on_pickup: !!f.cash_on_pickup, cash_hold_days: Math.min(30, Math.max(0, parseInt(f.cash_hold_days) || 0)), notify_emails: (f.notify_emails || '').trim() }, 'Envíos y pagos guardados') }} className="card space-y-4 p-5">
        <h3 className="font-bold text-white">Envíos y pagos</h3>
        <p className="text-sm text-muted">Los pagos online se cobran con Mercado Pago (tarjetas de crédito, débito y saldo MP). El costo de envío se suma automáticamente al total. Poné 0 para envío gratis.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Envío en Paso de los Toros ($U)</label><input type="number" min="0" className="input" value={f.shipping_local_cost ?? 0} onChange={(e) => setF({ ...f, shipping_local_cost: e.target.value })} /></div>
          <div><label className="label">Envío al interior del país ($U)</label><input type="number" min="0" className="input" value={f.shipping_interior_cost ?? 0} onChange={(e) => setF({ ...f, shipping_interior_cost: e.target.value })} /></div>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={!!f.cash_on_pickup} onChange={(e) => setF({ ...f, cash_on_pickup: e.target.checked })} />
          Permitir también "Efectivo al retirar en el local" (reserva sin pago online)
        </label>
        {f.cash_on_pickup && (
          <div className="max-w-sm">
            <label htmlFor="hold-days" className="label">Las reservas en efectivo vencen a los (días)</label>
            <input id="hold-days" type="number" min="0" max="30" className="input" value={f.cash_hold_days ?? 0} onChange={(e) => setF({ ...f, cash_hold_days: e.target.value })} />
            <p className="mt-1 text-xs text-muted">0 = no vencen nunca. Si ponés, por ejemplo, 3: una reserva no retirada se cancela sola a los 3 días y el stock vuelve a la venta. Al cliente se le informa el plazo al comprar. Solo aplica a reservas nuevas.</p>
          </div>
        )}
        <div>
          <label className="label">Emails que reciben aviso de cada venta</label>
          <input className="input" placeholder="ventas@gmail.com, otro@gmail.com" value={f.notify_emails || ''} onChange={(e) => setF({ ...f, notify_emails: e.target.value })} />
          <p className="mt-1 text-xs text-muted">Separados por coma. Si lo dejás vacío, el aviso llega a todos los Dueños del equipo. Se envía cuando se confirma un pago online o se reserva un pedido en efectivo.</p>
        </div>
        <button className="btn-primary">Guardar envíos y pagos</button>
      </form>

      <form onSubmit={(e) => { e.preventDefault(); update({ legal_name: (f.legal_name || '').trim(), rut: (f.rut || '').trim(), contact_email: (f.contact_email || '').trim() }, 'Datos de la empresa guardados') }} className="card space-y-4 p-5">
        <h3 className="font-bold text-white">Datos de la empresa (obligatorios por ley)</h3>
        <p className="text-xs text-muted">Se muestran en el pie de página y en los Términos. La ley de defensa del consumidor exige identificar al vendedor.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label htmlFor="lg-name" className="label">Razón social / titular</label><input id="lg-name" className="input" value={f.legal_name || ''} onChange={(e) => setF({ ...f, legal_name: e.target.value })} placeholder="Ej: Juan Pérez" /></div>
          <div><label htmlFor="lg-rut" className="label">RUT</label><input id="lg-rut" className="input" value={f.rut || ''} onChange={(e) => setF({ ...f, rut: e.target.value })} placeholder="21 234567 0012" /></div>
          <div><label htmlFor="lg-mail" className="label">Email de contacto</label><input id="lg-mail" type="email" className="input" value={f.contact_email || ''} onChange={(e) => setF({ ...f, contact_email: e.target.value })} /></div>
        </div>
        <button className="btn-primary">Guardar datos de la empresa</button>
      </form>
    </div>
  )
}
