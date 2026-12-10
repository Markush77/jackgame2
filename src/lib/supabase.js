import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) console.error('Faltan VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY')

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
})

export async function uploadFile(bucket, file, folder = '') {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `${folder ? folder + '/' : ''}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, { cacheControl: '31536000', upsert: false })
  if (error) throw error
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return { url: data.publicUrl, path }
}

export function storagePathFromUrl(url, bucket) {
  const marker = `/storage/v1/object/public/${bucket}/`
  const i = url?.indexOf(marker) ?? -1
  return i >= 0 ? decodeURIComponent(url.slice(i + marker.length)) : null
}
