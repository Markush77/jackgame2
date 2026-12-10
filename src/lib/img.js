// Versiones livianas de las fotos: miniatura WebP para tarjetas y WebP grande para el detalle.
// Las JPG originales se mantienen para WhatsApp / Google.
const LOCAL = /^\/products\/([^/]+)\.jpg$/
const STORAGE = /\/storage\/v1\/object\/public\/jg-products\/.+\.jpg$/

export function thumb(src) {
  if (!src) return src
  const m = src.match(LOCAL)
  if (m) return `/products/thumb/${m[1]}.webp`
  if (STORAGE.test(src)) return src.replace(/\.jpg$/, '.thumb.webp')
  return src
}

export function large(src) {
  const m = src?.match(LOCAL)
  return m ? `/products/${m[1]}.webp` : src
}

// Si la versión liviana no existe (fotos subidas antes de este cambio), vuelve a la original
export const fallback = (orig) => (e) => {
  if (orig && e.currentTarget.src !== new URL(orig, location.href).href) e.currentTarget.src = orig
}

// Achica una imagen en el navegador antes de subirla
export async function resizeImage(file, max, type = 'image/jpeg', quality = 0.82) {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  const ctx = c.getContext('2d')
  if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height) }
  ctx.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close?.()
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('No se pudo procesar la imagen'))), type, quality))
}
