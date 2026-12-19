import { lazy, Suspense, useEffect, useState } from 'react'
import { trackVisit } from './lib/track'
import { Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import CartDrawer from './components/CartDrawer'
import ProductModal from './components/ProductModal'
import MyOrders from './components/MyOrders'
import ThemeEffects from './components/ThemeEffects'
import { Toast, WhatsAppFloat } from './components/Floating'
import StorePage from './pages/StorePage'
import CookieNotice from './components/CookieNotice'
import MyData from './components/MyData'
import OrderPage from './pages/OrderPage'
import Watermark from './components/Watermark'

const AdminPage = lazy(() => import('./admin/AdminPage'))
const legal = (name) => lazy(() => import('./pages/Legal').then((m) => ({ default: m[name] })))
const Terms = legal('Terms'), Privacy = legal('Privacy'), Returns = legal('Returns'), Withdrawal = legal('Withdrawal')
const Loading = () => <p className="min-h-[60vh] p-10 text-center text-muted">Cargando…</p>

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => { trackVisit() }, [])
  const [query, setQuery] = useState('')
  return (
    <>
      <a href="#contenido" className="skip-link btn-primary">Saltar al contenido</a>
      <ThemeEffects />
      {!pathname.startsWith('/admin') && <Watermark />}
      <Header query={query} setQuery={setQuery} />
      <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<StorePage query={query} setQuery={setQuery} />} />
        <Route path="/producto/:slug" element={<StorePage query={query} setQuery={setQuery} />} />
        <Route path="/terminos" element={<Terms />} />
        <Route path="/privacidad" element={<Privacy />} />
        <Route path="/devoluciones" element={<Returns />} />
        <Route path="/arrepentimiento" element={<Withdrawal />} />
        <Route path="/pedido/:id" element={<OrderPage />} />
        <Route path="/admin/*" element={<Suspense fallback={<p className="p-10 text-center text-muted">Cargando panel…</p>}><AdminPage /></Suspense>} />
        <Route path="*" element={<StorePage query={query} setQuery={setQuery} />} />
      </Routes>
      </Suspense>
      <Footer />
      <ProductModal />
      <CartDrawer />
      <MyOrders />
      <MyData />
      <CookieNotice />
      {!pathname.startsWith('/admin') && <WhatsAppFloat />}
      <Toast />
    </>
  )
}
