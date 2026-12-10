import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import Modal from './Modal'

export default function MyData() {
  const { ui, setUi, user, toast, signOut } = useStore()
  const [confirmText, setConfirmText] = useState('')
  const [busy, setBusy] = useState(false)
  const close = () => { setUi((u) => ({ ...u, mydata: false })); setConfirmText('') }
  if (!user) return null
  const del = async () => {
    setBusy(true)
    const { error } = await supabase.rpc('jg_delete_my_account')
    setBusy(false)
    if (error) return toast(error.message, 'err')
    localStorage.removeItem('jg2-cart-v1')
    await signOut()
    close()
    toast('Tu cuenta y tus datos fueron eliminados')
  }
  return (
    <Modal open={!!ui.mydata} onClose={close} title="Mis datos y privacidad">
      <div className="space-y-4 p-5 text-sm">
        <div className="card p-4">
          <p className="label">Datos que guardamos de tu cuenta</p>
          <ul className="space-y-1">
            <li><span className="text-muted">Nombre:</span> {user.user_metadata?.full_name || '—'}</li>
            <li><span className="text-muted">Email:</span> {user.email}</li>
            <li><span className="text-muted">Cuenta creada:</span> {new Date(user.created_at).toLocaleDateString('es-UY')}</li>
            <li><span className="text-muted">Pedidos:</span> los ves en "Mis Pedidos", con los datos de entrega que cargaste en cada uno.</li>
          </ul>
          <p className="mt-2 text-muted">Los usamos solo para gestionar tus pedidos. No enviamos publicidad. <Link to="/privacidad" onClick={close} className="text-accent2 underline">Política de privacidad</Link></p>
        </div>
        <div className="rounded-2xl border border-red-500/40 bg-red-500/5 p-4">
          <p className="font-bold text-red-300">Borrar mi cuenta y mis datos</p>
          <p className="mt-1 text-muted">Se elimina tu cuenta y se anonimizan tus pedidos anteriores (nombre, email, teléfono y dirección). Esta acción no se puede deshacer. Si tenés pedidos en curso, esperá a que se entreguen.</p>
          <label htmlFor="del-confirm" className="label mt-3">Escribí BORRAR para confirmar</label>
          <input id="del-confirm" className="input" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
          <button onClick={del} disabled={confirmText.trim().toUpperCase() !== 'BORRAR' || busy} className="btn mt-3 w-full bg-red-600 text-white hover:bg-red-500">{busy ? 'Borrando…' : 'Borrar definitivamente'}</button>
        </div>
      </div>
    </Modal>
  )
}
