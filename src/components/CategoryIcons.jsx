// Íconos de categorías (trazo simple, mismo estilo que Icons.jsx). Se eligen desde el panel → Categorías.
const S = (d) => ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{d}</svg>
)

export const CATEGORY_ICONS = {
  gamepad: { label: 'Gaming / joystick', C: S(<><path d="M6 11h4M8 9v4" /><circle cx="15.5" cy="12" r=".6" fill="currentColor" /><circle cx="17.5" cy="10" r=".6" fill="currentColor" /><path d="M7.5 6h9a5 5 0 0 1 4.9 6l-.6 3.2a2.6 2.6 0 0 1-4.5 1.2L14.6 15H9.4l-1.7 1.4a2.6 2.6 0 0 1-4.5-1.2L2.6 12A5 5 0 0 1 7.5 6z" /></>) },
  console: { label: 'Consola', C: S(<><rect x="3" y="7" width="18" height="10" rx="2" /><path d="M7 12h3M8.5 10.5v3M15 11h.01M17 13h.01" /></>) },
  retro: { label: 'Retro / arcade', C: S(<><rect x="3" y="9" width="18" height="10" rx="2" /><path d="M8 9V5" /><circle cx="8" cy="4" r="1.5" /><circle cx="14" cy="14" r="1" /><circle cx="17" cy="14" r="1" /></>) },
  phone: { label: 'Celulares', C: S(<><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M11 18.5h2" /></>) },
  tablet: { label: 'Tablets', C: S(<><rect x="4" y="3" width="16" height="18" rx="2.5" /><path d="M11 18h2" /></>) },
  headphones: { label: 'Auriculares / audio', C: S(<><path d="M3 18v-6a9 9 0 0 1 18 0v6" /><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z" /></>) },
  speaker: { label: 'Parlantes', C: S(<><rect x="6" y="2.5" width="12" height="19" rx="2" /><circle cx="12" cy="14.5" r="3.5" /><circle cx="12" cy="7" r="1.2" /></>) },
  mouse: { label: 'Mouse / periféricos', C: S(<><rect x="6" y="3" width="12" height="18" rx="6" /><path d="M12 7v4" /></>) },
  keyboard: { label: 'Teclados', C: S(<><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></>) },
  laptop: { label: 'Notebooks', C: S(<><rect x="4" y="4.5" width="16" height="11" rx="1.5" /><path d="M2 19.5h20" /></>) },
  monitor: { label: 'Monitores / PC', C: S(<><rect x="2.5" y="3.5" width="19" height="13" rx="2" /><path d="M8 20.5h8M12 16.5v4" /></>) },
  tv: { label: 'Televisores', C: S(<><rect x="2.5" y="6" width="19" height="13" rx="2" /><path d="m8 2.5 4 3.5 4-3.5" /></>) },
  watch: { label: 'Relojes / smartwatch', C: S(<><rect x="6" y="6" width="12" height="12" rx="3" /><path d="M9 6 9.5 2.5h5L15 6M9 18l.5 3.5h5L15 18M12 10v2.5l1.5 1" /></>) },
  camera: { label: 'Cámaras', C: S(<><path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.3l1.6-2.5h7.2L17.2 7h2.3A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" /><circle cx="12" cy="13" r="3.5" /></>) },
  cable: { label: 'Cables y cargadores', C: S(<><path d="M9 2.5v4M15 2.5v4" /><path d="M6.5 6.5h11v4a5.5 5.5 0 0 1-11 0z" /><path d="M12 16v2.5a3 3 0 0 0 3 3h1" /></>) },
  battery: { label: 'Baterías / energía', C: S(<><rect x="2.5" y="7" width="17" height="10" rx="2" /><path d="M22 11v2M10.5 9.5 8.5 12h4l-2 2.5" /></>) },
  wifi: { label: 'Redes / internet', C: S(<><path d="M2 8.8a15 15 0 0 1 20 0M5 12.4a10 10 0 0 1 14 0M8.5 15.9a5 5 0 0 1 7 0" /><circle cx="12" cy="19" r=".8" fill="currentColor" /></>) },
  printer: { label: 'Impresoras', C: S(<><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><path d="M6 14h12v7H6z" /></>) },
  toy: { label: 'Juguetes', C: S(<><circle cx="12" cy="9" r="5" /><circle cx="7.5" cy="4.5" r="2" /><circle cx="16.5" cy="4.5" r="2" /><path d="M10.5 8.5h.01M13.5 8.5h.01M10.5 11a2.5 2.5 0 0 0 3 0M7.5 21v-3a4.5 4.5 0 0 1 9 0v3" /></>) },
  bike: { label: 'Rodados / monopatines', C: S(<><circle cx="5.5" cy="17" r="3.5" /><circle cx="18.5" cy="17" r="3.5" /><path d="M5.5 17 9 9h6l3.5 8M9 9 7.5 5.5H5M15 9l-3.5 8" /></>) },
  car: { label: 'Auto', C: S(<><path d="M5 17H3.5v-4.5L6 7h12l2.5 5.5V17H19" /><circle cx="7.5" cy="17" r="2" /><circle cx="16.5" cy="17" r="2" /><path d="M9.5 17h5M4 12.5h16" /></>) },
  home: { label: 'Hogar', C: S(<><path d="m3 10.5 9-7 9 7" /><path d="M5 9v11.5h14V9" /><path d="M10 20.5v-6h4v6" /></>) },
  light: { label: 'Iluminación / LED', C: S(<><path d="M9 18h6M10 21.5h4" /><path d="M12 2.5a6.5 6.5 0 0 0-4 11.6c.6.5 1 1.2 1 2v1.4h6v-1.4c0-.8.4-1.5 1-2a6.5 6.5 0 0 0-4-11.6z" /></>) },
  tools: { label: 'Herramientas / repuestos', C: S(<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />) },
  gift: { label: 'Regalos', C: S(<><rect x="3" y="8" width="18" height="4.5" rx="1" /><path d="M5 12.5v8.5h14v-8.5M12 8v13M12 8C10.5 4 6.5 4.5 7.5 7c.4 1 2.5 1 4.5 1zm0 0c1.5-4 5.5-3.5 4.5-1-.4 1-2.5 1-4.5 1z" /></>) },
  sun: { label: 'Verano / ventiladores', C: S(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>) },
  mic: { label: 'Micrófonos', C: S(<><rect x="9" y="2.5" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M8.5 21.5h7" /></>) },
  shield: { label: 'Protectores / seguridad', C: S(<><path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.4 7.5 10 4.3-1.6 7.5-5.4 7.5-10v-6z" /><path d="m9 12 2 2 4-4" /></>) },
  storage: { label: 'Memorias / pendrives', C: S(<><path d="M8 2.5h8v6H8z" /><rect x="6" y="8.5" width="12" height="13" rx="2" /><path d="M10.5 5h.01M13.5 5h.01" /></>) },
  plug: { label: 'Electricidad / pilas', C: S(<><path d="M9 2.5v5M15 2.5v5" /><path d="M6 7.5h12v3a6 6 0 0 1-12 0z" /><path d="M12 16.5v5" /></>) },
  scissors: { label: 'Cuidado personal', C: S(<><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.1 8.1 20 20M8.1 15.9 20 4" /></>) },
  ball: { label: 'Deportes', C: S(<><circle cx="12" cy="12" r="9.5" /><path d="m12 7.5 4 3-1.5 4.5h-5L8 10.5zM12 7.5V2.5M16 10.5l4.5-1.5M14.5 15l3 4M9.5 15l-3 4M8 10.5 3.5 9" /></>) },
  pencil: { label: 'Librería / oficina', C: S(<><path d="M15.5 4.5 19.5 8.5 8.5 19.5H4.5v-4z" /><path d="m13.5 6.5 4 4" /></>) },
  cup: { label: 'Cocina / botellas', C: S(<><path d="M4.5 8h12v6.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z" /><path d="M16.5 10h1.5a2.5 2.5 0 0 1 0 5h-1.5M8 2.5v2.5M12 2.5v2.5" /></>) },
  case: { label: 'Fundas', C: S(<><rect x="6" y="2.5" width="12" height="19" rx="3" /><rect x="8.5" y="5" width="3.5" height="4.5" rx="1" /></>) },
  box: { label: 'Otros', C: S(<><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="m3 8 9 5 9-5M12 13v8" /></>) },
}

// Ícono por defecto según el nombre, para categorías nuevas sin ícono elegido
const GUESS = [
  [/consol|ps5|playstation|xbox|nintendo/, 'console'], [/retro|arcade|family/, 'retro'], [/gam|juego|joystick/, 'gamepad'],
  [/funda/, 'case'], [/vidrio|protector|segur/, 'shield'], [/micr[oó]f/, 'mic'], [/almacen|memoria|pendrive/, 'storage'], [/electric|pila/, 'plug'], [/cuidado|pelo|belleza/, 'scissors'], [/deport|aire libre|camping/, 'ball'], [/librer|oficina/, 'pencil'], [/cocina|botella/, 'cup'], [/celu|phone|movil|móvil|tel[eé]fono/, 'phone'], [/tablet|ipad/, 'tablet'], [/auricul|audio|sonido/, 'headphones'], [/parlant/, 'speaker'],
  [/mouse|perif/, 'mouse'], [/teclad/, 'keyboard'], [/notebook|laptop/, 'laptop'], [/monitor|pc|comput/, 'monitor'],
  [/tele|tv|smart tv/, 'tv'], [/reloj|watch/, 'watch'], [/camar|cámar/, 'camera'], [/cable|cargad/, 'cable'],
  [/bater|power|energ/, 'battery'], [/red|wifi|router|internet/, 'wifi'], [/impres/, 'printer'], [/jugue|niñ|infantil/, 'toy'],
  [/rodad|bici|monopat|moto/, 'bike'], [/auto|coche/, 'car'], [/hogar|casa|deco|cocina/, 'home'], [/luz|led|ilumin/, 'light'],
  [/herram|repuest|servic/, 'tools'], [/regal/, 'gift'], [/verano|ventil|aire/, 'sun'],
]
export function categoryIcon(c) {
  if (c?.icon && CATEGORY_ICONS[c.icon]) return CATEGORY_ICONS[c.icon].C
  const n = (c?.name || '').toLowerCase()
  const hit = GUESS.find(([re]) => re.test(n))
  return CATEGORY_ICONS[hit ? hit[1] : 'box'].C
}

// Foto provisoria: ícono de la categoría (o de la principal) sobre un fondo suave, hasta que se cargue la foto real
export function NoImage({ cat, parent, className = '', iconClass = 'h-1/3 w-1/3' }) {
  const C = categoryIcon(cat?.icon || !parent ? cat : parent)
  return (
    <div className={`grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_40%,rgb(var(--accent)/.18),transparent_70%)] text-accent/70 ${className}`} role="img" aria-label="Foto próximamente">
      <C className={iconClass} />
    </div>
  )
}
