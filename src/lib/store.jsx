import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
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
  const roleRef = useRef(role); roleRef.current = role
  const [settings, setSettings] = useState(null)
  const [categories, setCategories] = useState([])
  // Productos: la tienda puede tener miles, así que solo se guardan en memoria los que se van viendo
  // (página del catálogo, destacados, carrito, producto abierto). id -> producto
  const [cache, setCache] = useState({})
  const [version, setVersion] = useState(0) // sube cuando cambian productos: el catálogo se vuelve a pedir
  const [categoryCounts, setCategoryCounts] = useState({})
  const [photos, setPhotos] = useState([])
  const [banners, setBanners] = useState([])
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
  const mergeProducts = useCallback((list) => {
    if (!list?.length) return
    setCache((c) => { const n = { ...c }; for (const p of list) n[p.id] = p; return n })
  }, [])
  const cacheRef = useRef(cache); cacheRef.current = cache
  const cartRef = useRef([])
  const fetchByIds = useCallback(async (ids) => {
    const uniq = [...new Set(ids)].filter(Boolean)
    if (!uniq.length) return []
    const { data } = await supabase.from('products').select('*').in('id', uniq)
    const found = new Set((data || []).map((p) => p.id))
    setCache((c) => {
      const n = { ...c }
      for (const p of data || []) n[p.id] = p
      for (const id of uniq) if (!found.has(id)) delete n[id] // borrado u oculto
      return n
    })
    return data || []
  }, [])
  const loadCounts = useCallback(async () => {
    const { data } = await supabase.rpc('jg_category_counts')
    setCategoryCounts(Object.fromEntries((data || []).map((r) => [r.category_id, Number(r.n)])))
  }, [])
  // Recarga lo que hay en memoria + carrito, y avisa al catálogo/destacados que vuelvan a pedir
  const loadProducts = useCallback(async () => {
    await fetchByIds([...Object.keys(cacheRef.current).map(Number), ...cartRef.current.map((i) => i.product_id)])
    setVersion((v) => v + 1)
    loadCounts()
  }, [fetchByIds, loadCounts])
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
  const loadBanners = useCallback(async () => {
    const { data } = await supabase.from('promo_banners').select('*').order('sort_order').order('id')
    setBanners(data || [])
  }, [])

  useEffect(() => {
    Promise.all([loadCategories(), loadSettings(), loadPhotos(), loadBanners(), loadCounts()]).finally(() => setLoading(false))
    let t
    const onProduct = (e) => {
      const id = e.new?.id ?? e.old?.id
      if (e.eventType === 'DELETE' || (e.new && !e.new.active && !roleRef.current)) {
        setCache((c) => { if (!(id in c)) return c; const n = { ...c }; delete n[id]; return n })
      } else if (e.new) setCache((c) => (id in c ? { ...c, [id]: e.new } : c)) // solo actualiza lo que ya está en memoria (cargas masivas no inundan al visitante)
      clearTimeout(t); t = setTimeout(() => { setVersion((v) => v + 1); loadCounts() }, 600)
    }
    const ch = supabase.channel('public-store')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, onProduct)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, loadCategories)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, loadSettings)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_photos' }, loadPhotos)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'promo_banners' }, loadBanners)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [loadCategories, loadSettings, loadPhotos, loadBanners, loadCounts]) // eslint-disable-line

  // al iniciar o cerrar sesión de personal cambian los productos visibles (ocultos)
  useEffect(() => { loadProducts() }, [role]) // eslint-disable-line

  // ---- Theme
  useEffect(() => {
    document.documentElement.dataset.theme = settings?.theme || 'default'
  }, [settings?.theme])

  // ---- Cart
  useEffect(() => { localStorage.setItem(CART_KEY, JSON.stringify(cart)) }, [cart])
  cartRef.current = cart
  // trae los productos del carrito que todavía no están en memoria
  const cartIds = cart.map((i) => i.product_id).join(',')
  useEffect(() => {
    const missing = cart.map((i) => i.product_id).filter((id) => !cacheRef.current[id])
    if (missing.length) fetchByIds(missing)
  }, [cartIds]) // eslint-disable-line

  const productById = cache
  const products = useMemo(() => Object.values(cache), [cache])
  const inCartQty = useCallback((productId) => cart.filter((c) => c.product_id === productId).reduce((a, c) => a + c.qty, 0), [cart])

  const toast = useCallback((msg, type = 'ok') => {
    const id = Date.now() + Math.random()
    setUi((u) => ({ ...u, toast: { msg, type, id } }))
    setTimeout(() => setUi((u) => (u.toast?.id === id ? { ...u, toast: null } : u)), type === 'err' ? 7000 : 3000)
  }, [])

  // si Google/Supabase devuelve un error al iniciar sesión, avisarlo en vez de volver en silencio
  useEffect(() => {
    const q = new URLSearchParams(window.location.hash.slice(1) || window.location.search)
    const err = q.get('error_description') || q.get('error')
    if (!err) return
    history.replaceState(null, '', window.location.pathname)
    const msg = /signups? not allowed/i.test(err)
      ? 'Esa cuenta de Google no está habilitada. Pedile al dueño que te agregue en Panel → Equipo.'
      : 'No se pudo iniciar sesión. Probá de nuevo.'
    setTimeout(() => toast(msg, 'err'), 300)
  }, [toast])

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
    const p = Object.values(cacheRef.current).find((x) => x.slug === routeSlug)
    if (p) { setUi((u) => ({ ...u, product: p.id })); return }
    let off = false
    supabase.from('products').select('*').eq('slug', routeSlug).maybeSingle().then(({ data }) => {
      if (off) return
      if (data) { mergeProducts([data]); setUi((u) => ({ ...u, product: data.id })) }
      else { navigate('/', { replace: true }); setTimeout(() => toast('Ese producto ya no está disponible', 'err'), 50) }
    })
    return () => { off = true }
  }, [routeSlug]) // eslint-disable-line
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
    settings, setSettings, categories, products, productById, mergeProducts, fetchByIds, version, categoryCounts, photos, banners, loadBanners, loading, loadProducts, loadCategories, loadSettings, loadPhotos,
    cart, cartLines, totals, addToCart, setQty, removeItem, clearCart, inCartQty,
    ui, setUi, toast, signIn, signOut, openProduct, closeProduct,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
