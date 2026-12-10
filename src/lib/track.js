// Estadísticas anónimas: no usa cookies ni guarda nada en el navegador.
// Solo suma contadores diarios (visitas, de dónde llegan, dispositivo, productos vistos, agregados al carrito).
import { supabase } from './supabase'

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp\/|preview|headless|lighthouse/i
const off = () => typeof navigator === 'undefined' || navigator.webdriver || BOT.test(navigator.userAgent) || location.pathname.startsWith('/admin')
const send = (args) => { if (!off()) supabase.rpc('jg_track', args).then(() => {}, () => {}) }

function source() {
  const p = new URLSearchParams(location.search)
  const tag = (p.get('utm_source') || p.get('ref') || '').toLowerCase()
  const ua = navigator.userAgent
  let host = ''
  try { host = document.referrer ? new URL(document.referrer).hostname : '' } catch { /* */ }
  const s = `${tag} ${host}`
  if (/instagram/.test(s) || /Instagram/.test(ua)) return 'instagram'
  if (/facebook|fb\b/.test(s) || /FBAN|FBAV/.test(ua)) return 'facebook'
  if (/whatsapp|wa\.me|^wa\b/.test(s)) return 'whatsapp'
  if (/tiktok/.test(s)) return 'tiktok'
  if (/google/.test(s)) return 'google'
  if (!host || host === location.hostname) return tag ? 'otro' : 'directo'
  return 'otro'
}
const device = () => /iPad|Tablet/i.test(navigator.userAgent) ? 'tablet' : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'celular' : 'computadora'
const section = () => { const s = location.pathname.split('/')[1] || ''; return s === '' ? '/' : s }

let visited = false
export function trackVisit() {
  if (visited) return
  visited = true
  send({ p_event: 'visit', p_source: source(), p_device: device(), p_path: section() })
}

const seen = new Set()
export function trackProductView(id) {
  if (!id || seen.has(id)) return
  seen.add(id)
  send({ p_event: 'product_view', p_product_id: id })
}
export const trackCartAdd = (id) => id && send({ p_event: 'cart_add', p_product_id: id })
