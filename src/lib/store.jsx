import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { matchPath, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import { priceInfo } from './format'
import { trackCartAdd } from './track'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const CART_KEY = 'jg2-cart-v1'
const keyOf = (productId, variant) => `${productId}::${variant || ''}`

export function StoreProvider({ children }) {
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [role, setRole] = useState(null) // 'owner' | 'staff' | null
  const [settings, setSettings] = useState(null)
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || [] } catch { return [] }
  })
  const [ui, setUi] = useState({ cart: false, orders: false, product: null, toast: null })
  const navigate = useNavigate()
  const location = useLocation()

  // ---- Auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user?.email) { setRole(null); return }
    supabase.from('admin_users').select('role').eq('email', session.user.email.toLowerCase()).maybeSingle()
      .then(({ data }) => setRole(data?.role || null))
  }, [session?.user?.email])

  // ---- Data
  const loadProducts = useCallback(async () => {
    const { data } = await supabase.from('products').select('*').order('sort_order').order('id')
    setProducts(data || [])
  }, [])
  const loadCategories = useCallback(async () => {
    const { data } = await supabase.from('categories').select('*').order('sort_order').order('name')
    setCategories(data || [])
  }, [])
  const loadSettings = useCallback(async () => {
    const { data } = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle()
    setSettings(data)
  }, [])
  const loadPhotos = useCallback(async () => {
    const { data } = await supabase.from('store_photos').select('*').order('sort_order').order('id')
    setPhotos(data || [])
  }, [])

  useEffect(() => {
    Promise.all([loadProducts(), loadCategories(), loadSettings(), loadPhotos()]).finally(() => setLoading(false))
    const ch = supabase.channel('public-store')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, loadProducts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, loadSettings)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_photos' }, loadPhotos)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [loadProducts, loadCategories, loadSettings, loadPhotos])

  // reload staff-visible products (inactive ones) after role resolves
  useEffect(() => { loadProducts() }, [role, loadProducts])

  // ---- Theme
  useEffect(() => {
    document.documentElement.dataset.theme = settings?.theme || 'default'
  }, [settings?.theme])

  // ---- Cart
  useEffect(() => { localStorage.setItem(CART_KEY, JSON.stringify(cart)) }, [cart])

  const productById = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products])
  const inCartQty = useCallback((productId) => cart.filter((c) => c.product_id === productId).reduce((a, c) => a + c.qty, 0), [cart])

  const toast = useCallback((msg, type = 'ok') => {
    const id = Date.now() + Math.random()
    setUi((u) => ({ ...u, toast: { msg, type, id } }))
    setTimeout(() => setUi((u) => (u.toast?.id === id ? { ...u, toast: null } : u)), 3000)
  }, [])

  const addToCart = useCallback((product, qty, variant = null) => {
    const available = product.stock - inCartQty(product.id)
    if (qty > available) { toast(available > 0 ? `Solo podés agregar ${available} más` : 'No hay más stock disponible', 'err'); return false }
    trackCartAdd(product.id)
    setCart((c) => {
      const k = keyOf(product.id, variant)
      const ex = c.find((i) => keyOf(i.product_id, i.variant) === k)
      return ex ? c.map((i) => (i === ex ? { ...i, qty: i.qty + qty } : i)) : [...c, { product_id: product.id, variant, qty }]
    })
    toast('Agregado al carrito 🛒')
    return true
  }, [inCartQty, toast])

  const setQty = useCallback((productId, variant, qty) => {
    setCart((c) => {
      const p = productById[productId]
      const others = c.filter((i) => i.product_id === productId && (i.variant || '') !== (variant || '')).reduce((a, i) => a + i.qty, 0)
      const max = Math.max(0, (p?.stock ?? 0) - others)
      const q = Math.min(Math.max(1, qty), max)
      if (qty > max) toast(`Stock máximo disponible: ${p?.stock ?? 0}`, 'err')
      return c.map((i) => (i.product_id === productId && (i.variant || '') === (variant || '') ? { ...i, qty: q } : i)).filter((i) => i.qty > 0)
    })
  }, [productById, toast])

  const removeItem = useCallback((productId, variant) => {
    setCart((c) => c.filter((i) => !(i.product_id === productId && (i.variant || '') === (variant || ''))))
  }, [])
  const clearCart = useCallback(() => setCart([]), [])

  const cartLines = useMemo(() => cart.map((i) => {
    const p = productById[i.product_id]
    if (!p) return null
    const pi = priceInfo(p, i.variant)
    return { ...i, product: p, ...pi, lineTotal: pi.final * i.qty, lineSave: (pi.base - pi.final) * i.qty }
  }).filter(Boolean), [cart, productById])

  const totals = useMemo(() => cartLines.reduce((a, l) => ({
    count: a.count + l.qty, subtotal: a.subtotal + l.base * l.qty, savings: a.savings + l.lineSave, total: a.total + l.lineTotal,
  }), { count: 0, subtotal: 0, savings: 0, total: 0 }), [cartLines])

  // ---- Producto abierto = URL /producto/:slug (links compartibles)
  const slugMatch = matchPath('/producto/:slug', location.pathname)
  const routeSlug = slugMatch?.params.slug || null
  useEffect(() => {
    if (!routeSlug) { setUi((u) => (u.product ? { ...u, product: null } : u)); return }
    if (loading) return
    const p = products.find((x) => x.slug === routeSlug)
    if (p) setUi((u) => ({ ...u, product: p.id }))
    else { navigate('/', { replace: true }); setTimeout(() => toast('Ese producto ya no está disponible', 'err'), 50) }
  }, [routeSlug, products, loading]) // eslint-disable-line
  const openProduct = useCallback((p) => navigate(`/producto/${p.slug}`, { state: { modal: true } }), [navigate])
  const closeProduct = useCallback(() => {
    if (location.state?.modal) navigate(-1)
    else navigate('/', { replace: true })
  }, [location.state, navigate])

  const signIn = useCallback(() => supabase.auth.signInWithOAuth({
    provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname },
  }), [])
  const signOut = useCallback(() => supabase.auth.signOut(), [])

  const value = {
    session, user: session?.user || null, authReady, role, isStaff: !!role, isOwner: role === 'owner',
    settings, setSettings, categories, products, photos, loading, loadProducts, loadCategories, loadSettings, loadPhotos,
    cart, cartLines, totals, addToCart, setQty, removeItem, clearCart, inCartQty,
    ui, setUi, toast, signIn, signOut, openProduct, closeProduct,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
