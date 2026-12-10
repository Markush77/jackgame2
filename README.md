# Jack Game 2 — Tienda online

Tienda web de **Jack Game 2** (tecnología, videojuegos, periféricos y servicio técnico) — Bulevar Artigas 428, Paso de los Toros, Tacuarembó, Uruguay.

**Stack:** React + Vite + Tailwind CSS · Supabase (PostgreSQL, Auth con Google, Storage, Realtime) · Netlify.

## Funcionalidades
- Badge "Abierto ahora / Cerrado" en tiempo real (zona `America/Montevideo`).
- Catálogo con búsqueda instantánea, categorías, filtros de oferta/stock y productos destacados.
- Control de stock real (sin stock / últimas unidades) y bloqueo de cantidades en modal y carrito.
- Ofertas con precio tachado, % de ahorro y versiones/variantes por producto (ej. GTA VI).
- Checkout híbrido (Google o invitado), retiro/envío, efectivo/transferencia/Mercado Pago, pedido guardado con RPC atómica que descuenta stock y botón para enviar el pedido por WhatsApp.
- "Mis Pedidos" con estado en tiempo real.
- Servicio técnico / encargos por WhatsApp, mapa, horarios, redes, galería del local (solo visible si hay fotos).
- Panel admin con roles `owner` / `staff`, métricas, gestión de pedidos (reversión automática de stock al cancelar), CRUD de productos con múltiples fotos, categorías, equipo, logo/banner, datos bancarios y 6 temáticas estacionales.

## Desarrollo
```bash
cp .env.example .env   # completar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

## Base de datos
El esquema completo (tablas, RPC, triggers, RLS, buckets y realtime) está en [`supabase/schema.sql`](supabase/schema.sql).
Para dar acceso de dueño a una cuenta de Google:
```sql
insert into public.admin_users (email, role) values ('email@gmail.com', 'owner');
```

## Deploy (Netlify)
Build: `npm run build` · Publish: `dist` · Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_WHATSAPP_NUMBER`. Redirección SPA en `netlify.toml` y `public/_redirects`.
