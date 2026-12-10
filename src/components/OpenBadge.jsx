import { useEffect, useState } from 'react'
import { storeStatus } from '../lib/hours'

export default function OpenBadge({ compact = false }) {
  const [s, setS] = useState(() => storeStatus())
  useEffect(() => { const t = setInterval(() => setS(storeStatus()), 30000); return () => clearInterval(t) }, [])
  return (
    <span title={s.detail} className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${s.open ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-red-500/40 bg-red-500/10 text-red-300'}`}>
      <span className={`h-2 w-2 rounded-full ${s.open ? 'dot-open bg-emerald-400' : 'bg-red-500'}`} />
      {s.label}{!compact && <span className="font-medium opacity-80">· {s.detail}</span>}
    </span>
  )
}
