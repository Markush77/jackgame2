import { lazy, Suspense, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import CartDrawer from './components/CartDrawer'
import ProductModal from './components/ProductModal'
import MyOrders from './components/MyOrders'
import ThemeEffects from './components/ThemeEffects'
import { Toast, WhatsAppFloat } from './components/Floating'
import StorePage from './pages/StorePage'
import OrderPage from './pages/OrderPage'

const AdminPage = lazy(() => import('./admin/AdminPage'))

export default function App() {
  const [query, setQuery] = useState('')
  return (
    <>
      <ThemeEffects />
      <Header query={query} setQuery={setQuery} />
      <Routes>
        <Route path="/" element={<StorePage query={query} setQuery={setQuery} />} />
        <Route path="/producto/:slug" element={<StorePage query={query} setQuery={setQuery} />} />
        <Route path="/pedido/:id" element={<OrderPage />} />
        <Route path="/admin/*" element={<Suspense fallback={<p className="p-10 text-center text-muted">Cargando panel…</p>}><AdminPage /></Suspense>} />
        <Route path="*" element={<StorePage query={query} setQuery={setQuery} />} />
      </Routes>
      <Footer />
      <ProductModal />
      <CartDrawer />
      <MyOrders />
      <WhatsAppFloat />
      <Toast />
    </>
  )
}
