-- Jack Game 2 · Cumplimiento legal (migración "jackgame2_compliance", ya aplicada)
-- Resumen de lo aplicado en Supabase:
--
-- 1) site_settings: legal_name, rut, contact_email (text not null default '')
--    -> se muestran en el pie de página y en /terminos.
-- 2) orders.terms_accepted_at timestamptz: consentimiento comprobable por pedido.
-- 3) jg_create_order(..., p_shipping_zone text default null, p_accept_terms boolean default false)
--    -> rechaza el pedido si p_accept_terms no es true; límites de longitud en los datos;
--       guarda terms_accepted_at = now().
-- 4) Tabla return_requests (Ley 17.250, botón de arrepentimiento):
--    kind withdrawal|return|warranty, order_number, name, contact, message,
--    status new|in_progress|resolved|rejected.
--    RLS: cualquiera inserta (status 'new'); solo el equipo lee/actualiza. En realtime.
-- 5) jg_delete_my_account() (authenticated): "Borrar mis datos". Rechaza si hay pedidos
--    en curso o si es miembro del equipo; anonimiza sus pedidos y borra auth.users.
-- 6) banner_subtitle sin superlativos ("las mejores ofertas" -> texto descriptivo).
--
-- El SQL completo está guardado en supabase_migrations.schema_migrations (name = 'jackgame2_compliance').

alter table public.site_settings
  add column if not exists legal_name text not null default '',
  add column if not exists rut text not null default '',
  add column if not exists contact_email text not null default '';

alter table public.orders add column if not exists terms_accepted_at timestamptz;

create table if not exists public.return_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('withdrawal','return','warranty')),
  order_number bigint,
  name text not null check (length(name) between 1 and 120),
  contact text not null check (length(contact) between 3 and 160),
  message text check (length(message) <= 1500),
  status text not null default 'new' check (status in ('new','in_progress','resolved','rejected'))
);
alter table public.return_requests enable row level security;

-- Migración "jackgame2_keep_one_owner": trigger jg_keep_one_owner en admin_users
-- impide quitar o pasar a Empleado al último Dueño.

-- Migración "jackgame2_backups": tabla jg_backups (solo Dueño), jg_backup_snapshot, jg_backup_now,
-- jg_restore_deleted (recupera productos/categorías borrados sin pisar lo existente), cron "jg-weekly-backup" (domingos).
-- Migración "jackgame2_cash_hold_expiry": site_settings.cash_hold_days (0 = no vencen), orders.hold_until
-- (se fija al reservar), jg_expire_cash_holds() + cron "jg-expire-cash-holds" (cada hora).

-- ---------------------------------------------------------------------------
-- Migration "jackgame2_stats" (applied via Supabase MCP): cookieless stats.
--   jg_stats_daily(day, kind, key, count)  -- daily counters only, no IPs,
--     no cookies, no visitor ids. RLS: owners read; anon/authenticated no direct access.
--   jg_stat_inc(kind, key)                 -- internal, day in America/Montevideo.
--   jg_track(p_event, p_source, p_device, p_product_id, p_path)
--     public RPC (security definer): ignores staff, whitelists values,
--     rate-limited 300/h per IP (bucket 'track_ip', fails silently).
-- Frontend: src/lib/track.js, admin tab src/admin/Stats.jsx.


-- Migration "jackgame2_big_catalog" (catálogo para miles de productos):
--   categories.parent_id (subcategorías, 1 nivel) y categories.icon (clave de CategoryIcons.jsx).
--   products.search_text / price_from / on_offer: los calcula el trigger jg_product_derive
--     (texto sin tildes con nombre, descripción, categoría y versiones; precio "desde"; si tiene oferta).
--   jg_catalog(q, cat, offer, stock, sort, limit, offset): catálogo paginado (security invoker → respeta RLS).
--   jg_category_counts(): productos activos por categoría (barra de íconos).
--   Probado con 5.000 productos en una transacción revertida: < 40 ms por consulta, 21 KB por página.

-- jackgame2_banners_watermark: tabla promo_banners (carrusel, RLS: lectura pública de activos, escritura solo Dueño)
-- y site_settings.bg_url / bg_opacity (foto de fondo tipo marca de agua).

-- jackgame2_fuzzy_search: jg_phon/jg_tri (fonética + trigramas sin extensiones), tabla jg_search_words
-- (vocabulario, RLS sin políticas: solo vía funciones), jg_fuzzy y jg_catalog tolerante a faltas de ortografía.

-- QA dic-2026: políticas de orders/admin_users con (select auth.*) para rendimiento;
-- funciones de trigger jg_keep_one_owner, jg_set_cash_hold, jg_words_trg sin EXECUTE para la API.
