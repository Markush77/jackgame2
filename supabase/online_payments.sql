-- =====================================================================
-- JACK GAME 2 · Pagos online (Mercado Pago) y costos de envío
-- Aplicado después de schema.sql. La versión vigente de jg_create_order
-- es la de este archivo (agrega p_shipping_zone y payment_status).
-- =====================================================================
create extension if not exists pg_cron;

alter table public.orders
  add column payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','pending','paid','rejected','expired','refunded')),
  add column mp_preference_id text,
  add column mp_payment_id text,
  add column paid_at timestamptz,
  add column shipping_zone text check (shipping_zone in ('local','interior')),
  add column shipping_cost numeric(12,2) not null default 0;

alter table public.site_settings
  add column shipping_local_cost numeric(12,2) not null default 0,
  add column shipping_interior_cost numeric(12,2) not null default 0,
  add column cash_on_pickup boolean not null default true;

-- jg_create_order(p_items, p_customer_name, p_customer_email, p_customer_phone,
--   p_delivery_method, p_address, p_payment_method, p_notes, p_shipping_zone)
--   * calcula envío según site_settings y zona
--   * solo acepta 'mercadopago' o 'cash' (si es retiro y cash_on_pickup = true)
--   * payment_status = 'pending' para mercadopago, 'unpaid' para efectivo
--   (mismo cuerpo que schema.sql con esas validaciones agregadas)

-- Comprobante público por uuid para invitados que vuelven de Mercado Pago
create or replace function public.jg_get_order(p_id uuid)
returns table (id uuid, order_number bigint, created_at timestamptz, customer_name text, delivery_method text,
  address text, shipping_zone text, payment_method text, payment_status text, status text, items jsonb,
  subtotal numeric, discount numeric, shipping_cost numeric, total numeric)
language sql stable security definer set search_path = public as $$
  select o.id, o.order_number, o.created_at, o.customer_name, o.delivery_method, o.address, o.shipping_zone,
    o.payment_method, o.payment_status, o.status, o.items, o.subtotal, o.discount, o.shipping_cost, o.total
  from public.orders o where o.id = p_id
$$;
grant execute on function public.jg_get_order(uuid) to anon, authenticated;

-- Pedidos online impagos: se cancelan a los 45 min (el trigger devuelve el stock)
create or replace function public.jg_expire_unpaid_orders() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.orders set payment_status = 'expired', status = 'cancelled'
   where payment_method = 'mercadopago' and payment_status in ('pending','rejected')
     and status = 'pending' and created_at < now() - interval '45 minutes';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.jg_expire_unpaid_orders() from public, anon, authenticated;
select cron.schedule('jg-expire-unpaid-orders', '*/5 * * * *', $$select public.jg_expire_unpaid_orders()$$);

-- Edge Function: supabase/functions/jg-payments (verify_jwt = false)
-- Secretos requeridos: MP_ACCESS_TOKEN (Access Token de producción de Mercado Pago)
