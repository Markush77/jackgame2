import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import { waLink, WA_DISPLAY } from '../lib/whatsapp'

const ADDRESS = 'Bulevar Artigas 428, Paso de los Toros, Tacuarembó, Uruguay'
const UPDATED = '10 de diciembre de 2026'

function useCompany() {
  const { settings } = useStore()
  return {
    name: settings?.legal_name?.trim() || 'Jack Game 2',
    rut: settings?.rut?.trim() || '',
    email: settings?.contact_email?.trim() || '',
  }
}

function Page({ title, children }) {
  useEffect(() => { window.scrollTo(0, 0); document.title = `${title} · Jack Game 2` }, [title])
  return (
    <main id="contenido" className="mx-auto max-w-3xl px-4 py-10">
      <Link to="/" className="text-sm text-muted hover:text-white">← Volver a la tienda</Link>
      <h1 className="mt-4 text-3xl font-extrabold text-white">{title}</h1>
      <p className="mt-1 text-sm text-muted">Última actualización: {UPDATED}</p>
      <div className="legal mt-6 space-y-4 leading-relaxed text-ink/90 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-white [&_li]:ml-5 [&_li]:list-disc [&_a]:text-accent2 [&_a]:underline">{children}</div>
    </main>
  )
}

function Contact() {
  const c = useCompany()
  return (
    <ul>
      <li>WhatsApp: <a href={waLink()} target="_blank" rel="noreferrer">{WA_DISPLAY}</a></li>
      {c.email && <li>Email: <a href={`mailto:${c.email}`}>{c.email}</a></li>}
      <li>En el local: {ADDRESS}</li>
    </ul>
  )
}

export function Terms() {
  const c = useCompany()
  return (
    <Page title="Términos y condiciones">
      <h2>1. Quiénes somos</h2>
      <p><b>{c.name}</b>{c.rut && <> · RUT {c.rut}</>} · {ADDRESS}. Tienda de tecnología, videojuegos, accesorios y servicio técnico. Al comprar en este sitio aceptás estos términos, que se rigen por la ley uruguaya, en particular la Ley N.º 17.250 de Relaciones de Consumo.</p>

      <h2>2. Precios y costos</h2>
      <ul>
        <li>Todos los precios están en <b>pesos uruguayos ($U)</b> y son <b>precios finales con impuestos incluidos</b>.</li>
        <li><b>No hay costos ocultos.</b> El único costo adicional posible es el envío, que se muestra antes de confirmar la compra. El retiro en el local es gratis.</li>
        <li>No cobramos recargo por pagar online. Si elegís pagar en cuotas, el banco o emisor de tu tarjeta puede aplicar sus propios intereses, que Mercado Pago te muestra antes de pagar.</li>
        <li>Los precios de oferta valen mientras estén publicados y haya stock.</li>
      </ul>

      <h2>3. Stock y pedidos</h2>
      <ul>
        <li>El stock que mostramos es el real del local. Al confirmar el pedido, las unidades quedan reservadas a tu nombre.</li>
        <li>Si elegís pagar online, la reserva dura 40 minutos. Si el pago no se completa en ese plazo, el pedido se cancela automáticamente y no se te cobra nada.</li>
        <li>Si reservás para pagar en efectivo al retirar y al comprar te indicamos un plazo de reserva, pasado ese plazo sin retirar el pedido se cancela automáticamente y las unidades vuelven a la venta. No se cobra nada.</li>
        <li>Si por un error excepcional no pudiéramos entregar un producto pagado, te devolvemos el 100% del dinero.</li>
      </ul>

      <h2>4. Pagos</h2>
      <p>Los pagos online se procesan a través de <b>Mercado Pago</b>. Nosotros no vemos ni guardamos los datos de tu tarjeta. También podés reservar y pagar en efectivo al retirar en el local, cuando esa opción está disponible.</p>

      <h2>5. Entregas</h2>
      <p>Podés retirar en el local en el horario publicado o pedir envío a Paso de los Toros o al interior del país. Te avisamos por WhatsApp o email cuando el pedido esté listo o despachado.</p>

      <h2>6. Derecho de arrepentimiento, cambios y garantía</h2>
      <p>Tenés <b>5 días hábiles</b> para arrepentirte de una compra hecha a distancia (art. 16, Ley 17.250). El detalle está en <Link to="/devoluciones">Cambios, devoluciones y garantía</Link>, y podés iniciarlo desde el <Link to="/arrepentimiento">botón de arrepentimiento</Link>.</p>

      <h2>7. Compras de menores de edad</h2>
      <p>Para comprar tenés que ser mayor de 18 años o contar con la autorización de tu madre, padre o tutor, que es responsable de la compra. Algunos productos, como los videojuegos, tienen una clasificación por edad indicada por su fabricante.</p>

      <h2>8. Imágenes, marcas e inteligencia artificial</h2>
      <ul>
        <li>Las imágenes de los productos son <b>ilustrativas</b>. Algunas piezas promocionales fueron creadas o editadas con herramientas de <b>inteligencia artificial</b>. Lo que vale es la descripción del producto. Ante cualquier duda, consultanos antes de comprar.</li>
        <li>Las marcas y logos que aparecen (PlayStation, Grand Theft Auto, Mercado Pago, etc.) pertenecen a sus respectivos dueños y se usan solo para identificar los productos. {c.name} no está afiliado a esas empresas.</li>
      </ul>

      <h2>9. Opiniones y publicidad</h2>
      <p>No publicamos reseñas ni testimonios inventados, y las promociones indican claramente sus condiciones.</p>

      <h2>10. Contacto</h2>
      <Contact />
    </Page>
  )
}

export function Privacy() {
  const c = useCompany()
  return (
    <Page title="Política de privacidad">
      <p>En {c.name}{c.rut && <> (RUT {c.rut})</>} cuidamos tus datos según la <b>Ley N.º 18.331 de Protección de Datos Personales</b> y su reglamentación. El responsable de la base de datos es {c.name}, con domicilio en {ADDRESS}.</p>

      <h2>Qué datos pedimos (solo los necesarios)</h2>
      <ul>
        <li><b>Para hacer un pedido:</b> nombre, celular y, si pagás online, email para el comprobante. La dirección solo si elegís envío.</li>
        <li><b>Si ingresás con Google:</b> nombre, email y foto de perfil, para mostrarte "Mis Pedidos". No accedemos a tu contraseña ni a otros datos de tu cuenta de Google.</li>
        <li><b>Datos de pago:</b> los procesa Mercado Pago. Nosotros no recibimos ni guardamos datos de tarjetas.</li>
      </ul>

      <h2>Para qué los usamos</h2>
      <p>Solo para preparar, cobrar y entregar tu pedido, avisarte de su estado y atender garantías o devoluciones. <b>No vendemos ni cedemos tus datos</b> y <b>no te enviamos publicidad por email</b>. Si alguna vez lo hiciéramos, sería solo con tu consentimiento y con un link para darte de baja en cada mensaje.</p>

      <h2>Consentimiento</h2>
      <p>Al confirmar un pedido aceptás expresamente esta política. Registramos la fecha y hora de esa aceptación.</p>

      <h2>Servicios externos que usamos</h2>
      <ul>
        <li><b>Supabase</b>: base de datos e inicio de sesión. Guarda pedidos, productos y cuentas.</li>
        <li><b>Netlify</b>: alojamiento del sitio web.</li>
        <li><b>Google</b>: inicio de sesión opcional, y el mapa del local, que solo se carga si tocás "Ver mapa".</li>
        <li><b>Mercado Pago</b>: procesamiento de pagos online.</li>
        <li><b>Resend</b>: envío de emails internos al negocio cuando entra una venta.</li>
        <li><b>WhatsApp</b>: solo si decidís escribirnos.</li>
      </ul>
      <p>Algunos de estos proveedores procesan datos fuera de Uruguay, con medidas de seguridad adecuadas.</p>

      <h2>Cookies y almacenamiento</h2>
      <p>No usamos cookies de publicidad ni de seguimiento. El sitio guarda en tu navegador solo lo indispensable para funcionar: tu carrito, tu sesión si ingresás con Google y si ya viste el aviso de cookies. Podés borrarlo desde la configuración de tu navegador.</p>
      <h2>Estadísticas de visitas</h2>
      <p>Para saber qué productos interesan más, contamos en forma anónima y agregada las visitas, los productos vistos y agregados al carrito, el tipo de dispositivo (celular o computadora) y el sitio desde el que llegaste (por ejemplo, Instagram o Google). No usamos cookies ni identificadores para esto y no guardamos datos que permitan saber quién sos. Para evitar abusos, la dirección IP se usa de forma temporal y se borra en un plazo máximo de 2 días.</p>

      <h2>Tus derechos</h2>
      <p>Podés <b>acceder, rectificar, actualizar o suprimir</b> tus datos cuando quieras y sin costo:</p>
      <ul>
        <li>Si ingresaste con Google: menú de tu usuario → <b>"Mis datos y privacidad"</b> → <b>"Borrar mi cuenta y mis datos"</b>.</li>
        <li>Si compraste como invitado: escribinos por los medios de contacto indicados abajo y lo hacemos en un plazo máximo de 5 días hábiles.</li>
      </ul>
      <p>Conservamos solo los datos de facturación que la ley nos obliga a guardar. Los pedidos de cuentas borradas quedan anonimizados. También podés presentar reclamos ante la Unidad Reguladora y de Control de Datos Personales (URCDP).</p>

      <h2>Menores de edad</h2>
      <p>Si sos menor de 18 años, necesitás la autorización de tu madre, padre o tutor para comprar y darnos tus datos.</p>

      <h2>Contacto</h2>
      <Contact />
    </Page>
  )
}

export function Returns() {
  return (
    <Page title="Cambios, devoluciones y garantía">
      <h2>Derecho de arrepentimiento (5 días hábiles)</h2>
      <p>Si compraste por la web, tenés <b>5 días hábiles</b> desde que recibiste o retiraste el producto para arrepentirte, sin dar explicaciones y sin costo (art. 16 de la Ley 17.250).</p>
      <ul>
        <li>Inicialo desde el <Link to="/arrepentimiento">botón de arrepentimiento</Link> o por WhatsApp.</li>
        <li>El producto se devuelve en el local o se coordina su retiro, con sus accesorios y en el mismo estado en que lo recibiste.</li>
        <li>Te devolvemos <b>el total pagado, incluido el envío</b>, por el mismo medio de pago. En pagos con Mercado Pago, el reintegro se hace desde Mercado Pago y su acreditación depende de tu banco o tarjeta.</li>
      </ul>

      <h2>Productos digitales</h2>
      <p>En los juegos o cuentas digitales (por ejemplo, GTA VI cuenta primaria o secundaria) podés arrepentirte mientras no te hayamos entregado los datos de acceso. Una vez entregados, si la cuenta presenta algún problema, la solucionamos o te devolvemos el dinero.</p>

      <h2>Garantía</h2>
      <ul>
        <li>Todos los productos tienen la garantía legal y, cuando corresponde, la del fabricante. El plazo de garantía de cada producto lo informamos en la boleta o al momento de la compra.</li>
        <li>Si un producto viene fallado, lo reparamos, lo cambiamos o te devolvemos el dinero.</li>
        <li>La garantía no cubre golpes, humedad o mal uso.</li>
      </ul>

      <h2>Cambios</h2>
      <p>Si querés cambiar un producto que está en perfecto estado y en su caja original, escribinos dentro de los 5 días hábiles y lo coordinamos.</p>

      <h2>Contacto</h2>
      <Contact />
    </Page>
  )
}

export function Withdrawal() {
  const { toast } = useStore()
  const [f, setF] = useState({ kind: 'withdrawal', order: '', name: '', contact: '', message: '' })
  const [done, setDone] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    const at = new Date().toLocaleString('es-UY', { timeZone: 'America/Montevideo' })
    if (e.currentTarget.website?.value) return setDone({ ...f, at }) // bot: campo trampa completado
    setBusy(true)
    const { error } = await supabase.rpc('jg_submit_request', {
      p_kind: f.kind, p_order_number: f.order ? Number(String(f.order).replace(/\D/g, '')) || null : null,
      p_name: f.name.trim(), p_contact: f.contact.trim(), p_message: f.message.trim() || null,
    })
    setBusy(false)
    if (error) return toast('No se pudo enviar: ' + error.message, 'err')
    setDone({ ...f, at })
  }
  const KIND = { withdrawal: 'Arrepentimiento de compra', return: 'Cambio o devolución', warranty: 'Reclamo de garantía' }
  return (
    <Page title="Botón de arrepentimiento">
      <p>Usá este formulario para arrepentirte de una compra (dentro de los 5 días hábiles), pedir un cambio o hacer un reclamo de garantía. Te respondemos en un plazo máximo de 2 días hábiles.</p>
      {done ? (
        <div className="card p-5">
          <p className="text-lg font-bold text-white">✅ Solicitud recibida</p>
          <p className="mt-1 text-sm">Registramos tu solicitud de <b>{KIND[done.kind]}</b>{done.order && <> del pedido <b>#{done.order}</b></>} el {done.at}. Guardá esta pantalla como constancia.</p>
          <a href={waLink(`Hola! Envié una solicitud de ${KIND[done.kind]}${done.order ? ` del pedido #${done.order}` : ''} desde la web. Nombre: ${done.name}`)} target="_blank" rel="noreferrer" className="btn-wa mt-4 text-sm">Avisar también por WhatsApp (opcional)</a>
        </div>
      ) : (
        <form onSubmit={submit} className="card space-y-3 p-5">
          <div>
            <label htmlFor="rr-kind" className="label">Tipo de solicitud</label>
            <select id="rr-kind" className="input" value={f.kind} onChange={set('kind')}>
              {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label htmlFor="rr-order" className="label">N.º de pedido</label><input id="rr-order" className="input" inputMode="numeric" placeholder="Ej: 1005" value={f.order} onChange={set('order')} /></div>
            <div><label htmlFor="rr-name" className="label">Nombre *</label><input id="rr-name" className="input" required maxLength={120} value={f.name} onChange={set('name')} autoComplete="name" /></div>
          </div>
          <div><label htmlFor="rr-contact" className="label">Celular o email para responderte *</label><input id="rr-contact" className="input" required maxLength={160} value={f.contact} onChange={set('contact')} /></div>
          <div><label htmlFor="rr-msg" className="label">Detalle (opcional)</label><textarea id="rr-msg" className="input min-h-[90px]" maxLength={1500} value={f.message} onChange={set('message')} /></div>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
          <button disabled={busy} className="btn-primary w-full">{busy ? 'Enviando…' : 'Enviar solicitud'}</button>
        </form>
      )}
      <p className="text-sm text-muted">Más información en <Link to="/devoluciones">Cambios, devoluciones y garantía</Link>.</p>
    </Page>
  )
}
