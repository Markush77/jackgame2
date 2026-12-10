// Herramientas de pedidos para el panel: exportar a Excel (CSV) e imprimir comprobante / etiqueta.
import { STATUS, PAY_STATUS, PAYMENT, ZONE, money } from '../lib/format'

const TZ = 'America/Montevideo'
const fDate = (d) => new Date(d).toLocaleString('es-UY', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// ---------- Excel ----------
const cell = (v) => {
  if (v === null || v === undefined) return ''
  if (typeof v === 'number') return String(v).replace('.', ',')
  const s = String(v).replace(/\r?\n/g, ' ')
  // Evita que Excel interprete el texto como fórmula
  const safe = /^[=+\-@\t]/.test(s) ? `'${s}` : s
  return /[;"]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function exportOrdersCSV(orders, from, to) {
  const head = ['N° pedido', 'Fecha', 'Cliente', 'Celular', 'Email', 'Entrega', 'Zona', 'Dirección', 'Forma de pago', 'Estado del pago',
    'Estado del pedido', 'Productos', 'Unidades', 'Subtotal ($U)', 'Descuento ($U)', 'Envío ($U)', 'Total ($U)', 'ID pago Mercado Pago', 'Notas']
  const rows = orders.map((o) => [
    o.order_number, fDate(o.created_at), o.customer_name, o.customer_phone, o.customer_email,
    o.delivery_method === 'shipping' ? 'Envío' : 'Retiro', o.shipping_zone ? ZONE[o.shipping_zone] : '', o.address,
    PAYMENT[o.payment_method] || o.payment_method, PAY_STATUS[o.payment_status]?.label.replace(' ✔', '') || o.payment_status,
    STATUS[o.status]?.label || o.status,
    (o.items || []).map((i) => `${i.qty} x ${i.name}${i.variant ? ` (${i.variant})` : ''}`).join(' | '),
    (o.items || []).reduce((a, i) => a + i.qty, 0),
    Number(o.subtotal), Number(o.discount), Number(o.shipping_cost || 0), Number(o.total), o.mp_payment_id, o.notes,
  ])
  const valid = orders.filter((o) => o.status !== 'cancelled')
  const sum = (k) => valid.reduce((a, o) => a + Number(o[k] || 0), 0)
  rows.push([], ['', '', `Totales sin cancelados (${valid.length} pedidos)`, '', '', '', '', '', '', '', '', '', valid.reduce((a, o) => a + (o.items || []).reduce((b, i) => b + i.qty, 0), 0),
    sum('subtotal'), sum('discount'), sum('shipping_cost'), sum('total')])
  const csv = '﻿' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = `ventas-jackgame2-${from}-a-${to}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// ---------- Impresión ----------
const STORE = 'Bulevar Artigas 428, Paso de los Toros, Tacuarembó'

function openPrint(title, body) {
  const w = window.open('', '_blank', 'width=820,height=900')
  if (!w) { alert('Permití las ventanas emergentes para imprimir.'); return }
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    *{box-sizing:border-box} body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111;margin:0;padding:24px;font-size:14px}
    h1{font-size:20px;margin:0} .muted{color:#555} table{width:100%;border-collapse:collapse;margin:14px 0}
    td,th{padding:6px 4px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top} td.r,th.r{text-align:right}
    .tot td{font-weight:700;font-size:16px;border-bottom:0} .row{display:flex;justify-content:space-between;gap:20px}
    .box{border:1px solid #bbb;border-radius:8px;padding:12px;margin-top:12px} .small{font-size:11px}
    .label{border:2px dashed #333;border-radius:10px;padding:18px;max-width:520px} .label .to{font-size:22px;font-weight:800;margin:6px 0}
    .label .big{font-size:17px} @media print{body{padding:0} .noprint{display:none}}
    .btn{display:inline-block;margin:0 8px 18px 0;padding:8px 14px;border-radius:8px;border:1px solid #333;background:#fff;cursor:pointer;font-size:14px}
  </style></head><body><div class="noprint"><button class="btn" onclick="print()">Imprimir</button><button class="btn" onclick="close()">Cerrar</button></div>${body}</body></html>`)
  w.document.close()
  w.focus()
  setTimeout(() => w.print(), 300)
}

const seller = (s) => {
  const legal = s?.legal_name?.trim(), rut = s?.rut?.trim()
  return `<b>${esc(legal || 'Jack Game 2')}</b>${legal ? ' · Jack Game 2' : ''}${rut ? `<br>RUT ${esc(rut)}` : ''}<br>${STORE}<br>WhatsApp 094 311 050${s?.contact_email ? ` · ${esc(s.contact_email)}` : ''}`
}

export function printReceipt(o, settings) {
  const items = (o.items || []).map((i) => `<tr><td>${i.qty}</td><td>${esc(i.name)}${i.variant ? ` <span class="muted">(${esc(i.variant)})</span>` : ''}</td><td class="r">${money(i.unit_price)}</td><td class="r">${money(i.unit_price * i.qty)}</td></tr>`).join('')
  openPrint(`Pedido #${o.order_number}`, `
    <div class="row"><div><h1>Comprobante de pedido #${o.order_number}</h1><p class="muted">${fDate(o.created_at)}</p></div><div class="small" style="text-align:right">${seller(settings)}</div></div>
    <div class="box"><b>Cliente:</b> ${esc(o.customer_name)} · ${esc(o.customer_phone)}${o.customer_email ? ` · ${esc(o.customer_email)}` : ''}<br>
      <b>Entrega:</b> ${o.delivery_method === 'shipping' ? `Envío${o.shipping_zone ? ` (${ZONE[o.shipping_zone]})` : ''} — ${esc(o.address)}` : 'Retiro en el local'}<br>
      <b>Pago:</b> ${esc(PAYMENT[o.payment_method])} · ${esc(PAY_STATUS[o.payment_status]?.label)}${o.mp_payment_id ? ` (Mercado Pago #${esc(o.mp_payment_id)})` : ''}</div>
    <table><thead><tr><th>Cant.</th><th>Producto</th><th class="r">Precio</th><th class="r">Importe</th></tr></thead><tbody>${items}
      ${Number(o.discount) > 0 ? `<tr><td></td><td>Descuento por ofertas (ya aplicado)</td><td></td><td class="r">-${money(o.discount)}</td></tr>` : ''}
      ${Number(o.shipping_cost) > 0 ? `<tr><td></td><td>Envío</td><td></td><td class="r">${money(o.shipping_cost)}</td></tr>` : ''}
      <tr class="tot"><td></td><td>Total</td><td></td><td class="r">${money(o.total)}</td></tr></tbody></table>
    ${o.notes ? `<p><b>Notas:</b> ${esc(o.notes)}</p>` : ''}
    <p class="small muted">Precios en pesos uruguayos con impuestos incluidos. Comprobante interno del pedido: no válido como factura. Derecho de arrepentimiento: 5 días hábiles desde la entrega (Ley 17.250).</p>
    <p class="small" style="margin-top:40px">Recibí conforme: ____________________________ &nbsp; Fecha: ____/____/______</p>`)
}

export function printLabel(o, settings) {
  openPrint(`Etiqueta #${o.order_number}`, `
    <div class="label">
      <div class="small muted">DESTINATARIO</div>
      <div class="to">${esc(o.customer_name)}</div>
      <div class="big">${esc(o.address || 'Retiro en el local')}</div>
      <div class="big">Cel: ${esc(o.customer_phone)}</div>
      ${o.shipping_zone ? `<div class="muted">${ZONE[o.shipping_zone]}</div>` : ''}
      <hr style="margin:14px 0;border:0;border-top:1px solid #999">
      <div class="small muted">REMITENTE</div>
      <div class="small">${seller(settings)}</div>
      <div style="margin-top:10px;font-weight:800">Pedido #${o.order_number} · ${(o.items || []).reduce((a, i) => a + i.qty, 0)} artículo(s)</div>
    </div>`)
}
