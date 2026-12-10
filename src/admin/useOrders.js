import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useAllOrders() {
  const [orders, setOrders] = useState(null)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(1000)
    if (!error) setOrders(data)
  }, [])
  useEffect(() => {
    load()
    const ch = supabase.channel('admin-orders').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [load])
  return { orders, reload: load }
}
