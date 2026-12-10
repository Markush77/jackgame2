import { createClient } from '@supabase/supabase-js'
import { resizeImage } from './img'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) console.error('Faltan VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY')

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
})

// photo: true -> se comprime a JPG (máx. 1200 px) y, en productos, se sube también una miniatura WebP
export async function uploadFile(bucket, file, folder = '', { photo = false, max = 1200 } = {}) {
  if (!file.type.startsWith('image/')) throw new Error('El archivo tiene que ser una imagen')
  const id = `${folder ? folder + '/' : ''}${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  let body = file, path = `${id}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`
  if (photo && file.type !== 'image/gif' && file.type !== 'image/svg+xml') {
    try {
      body = await resizeImage(file, max)
      path = `${id}.jpg`
      if (bucket === 'jg-products') {
        let small = await resizeImage(file, 480, 'image/webp', 0.74)
        if (small.type !== 'image/webp') small = await resizeImage(file, 480, 'image/jpeg', 0.74) // Safari no genera WebP
        await supabase.storage.from(bucket).upload(`${id}.thumb.webp`, small, { cacheControl: '31536000', contentType: small.type })
      }
    } catch (e) { console.warn('No se pudo comprimir, se sube original', e); body = file }
  }
  const { error } = await supabase.storage.from(bucket).upload(path, body, { cacheControl: '31536000', upsert: false, contentType: body.type || file.type })
  if (error) throw error
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return { url: data.publicUrl, path }
}

export function storagePathFromUrl(url, bucket) {
  const marker = `/storage/v1/object/public/${bucket}/`
  const i = url?.indexOf(marker) ?? -1
  return i >= 0 ? decodeURIComponent(url.slice(i + marker.length)) : null
}
