-- =====================================================================
-- JACK GAME 2 · Esquema completo de Supabase (ya aplicado en producción)
-- Tablas, funciones RPC, triggers, RLS, Storage y Realtime.
-- =====================================================================

create table public.admin_users (
  email text primary key check (email = lower(email)),
  role text not null check (role in ('owner','staff')),
  created_at timestamptz not null default now()
);

create table public.categories (
  id bigint generated always as identity primary key,
  name text not null unique,
  slug text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id bigint generated always as identity primary key,
  name text not null,
  description text not null default '',
  category_id bigint references public.categories(id) on delete set null,
  price numeric(12,2) not null check (price >= 0),
  offer_active boolean not null default false,
  offer_price numeric(12,2) check (offer_price is null or offer_price >= 0),
  stock int not null default 0 check (stock >= 0),
  images text[] not null default '{}',
  variants jsonb not null default '[]'::jsonb, -- [{name, price, offer_price}]
  featured boolean not null default false,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.products(category_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity (start with 1001) unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text,
  customer_phone text not null,
  delivery_method text not null check (delivery_method in ('pickup','shipping')),
  address text,
  payment_method text not null check (payment_method in ('cash','transfer','mercadopago')),
  notes text,
  items jsonb not null,
  subtotal numeric(12,2) not null,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  status text not null default 'pending' check (status in ('pending','confirmed','ready','delivered','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.orders(user_id);
create index on public.orders(created_at desc);

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  theme text not null default 'default' check (theme in ('default','christmas','halloween','easter','anniversary','cyber')),
  logo_url text,
  banner_url text,
  banner_title text default 'Tecnología, gaming y accesorios',
  banner_subtitle text default 'Las mejores ofertas de Paso de los Toros. Retiro en el local o envío a todo el país.',
  bank_info text default '',
  mercadopago_link text default '',
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1);

create table public.store_photos (
  id bigint generated always as identity primary key,
  url text not null,
  path text,
  caption text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ============ ROLE HELPERS ============
create or replace function public.jg_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.admin_users where email = lower(coalesce(auth.jwt()->>'email',''))
$$;
create or replace function public.jg_is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.jg_role() in ('owner','staff'), false)
$$;
create or replace function public.jg_is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.jg_role() = 'owner', false)
$$;

create or replace function public.jg_touch() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger trg_products_touch before update on public.products for each row execute function public.jg_touch();
create trigger trg_orders_touch before update on public.orders for each row execute function public.jg_touch();
create trigger trg_settings_touch before update on public.site_settings for each row execute function public.jg_touch();

create or replace function public.jg_protect_last_owner() returns trigger language plpgsql set search_path = public as $$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner') then
    if (select count(*) from public.admin_users where role = 'owner') <= 1 then
      raise exception 'No se puede quitar el último dueño';
    end if;
  end if;
  return coalesce(new, old);
end $$;
create trigger trg_last_owner before update or delete on public.admin_users for each row execute function public.jg_protect_last_owner();

-- ============ CREAR PEDIDO (atómico, precios calculados en el servidor) ============
create or replace function public.jg_create_order(
  p_items jsonb, p_customer_name text, p_customer_email text, p_customer_phone text,
  p_delivery_method text, p_address text, p_payment_method text, p_notes text
) returns table (id uuid, order_number bigint, total numeric)
language plpgsql security definer set search_path = public as $$
declare
  it jsonb; prod public.products; v jsonb; qty int; vname text;
  unit numeric; base numeric; lines jsonb := '[]'::jsonb;
  v_sub numeric := 0; v_disc numeric := 0; new_id uuid; new_num bigint;
  need jsonb := '{}'::jsonb; k text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El carrito está vacío';
  end if;
  if coalesce(trim(p_customer_name),'') = '' or coalesce(trim(p_customer_phone),'') = '' then
    raise exception 'Nombre y teléfono son obligatorios';
  end if;
  if p_delivery_method = 'shipping' and coalesce(trim(p_address),'') = '' then
    raise exception 'Ingresá la dirección de envío';
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    qty := (it->>'qty')::int;
    if qty is null or qty <= 0 or qty > 999 then raise exception 'Cantidad inválida'; end if;
    k := (it->>'product_id');
    need := jsonb_set(need, array[k], to_jsonb(coalesce((need->>k)::int,0) + qty));
  end loop;

  for k in select key from jsonb_each(need) order by key::bigint loop
    select * into prod from public.products p where p.id = k::bigint for update;
    if not found or not prod.active then raise exception 'Producto no disponible (id %)', k; end if;
    if prod.stock < (need->>k)::int then
      raise exception 'Stock insuficiente para "%": quedan % unidades', prod.name, prod.stock;
    end if;
  end loop;

  for it in select * from jsonb_array_elements(p_items) loop
    select * into prod from public.products p where p.id = (it->>'product_id')::bigint;
    qty := (it->>'qty')::int;
    vname := nullif(it->>'variant','');
    if jsonb_array_length(prod.variants) > 0 then
      select x into v from jsonb_array_elements(prod.variants) x where x->>'name' = vname limit 1;
      if v is null then raise exception 'Elegí una versión válida para "%"', prod.name; end if;
      base := (v->>'price')::numeric;
      unit := case when prod.offer_active and nullif(v->>'offer_price','') is not null then (v->>'offer_price')::numeric else base end;
    else
      vname := null;
      base := prod.price;
      unit := case when prod.offer_active and prod.offer_price is not null and prod.offer_price < prod.price then prod.offer_price else prod.price end;
    end if;
    v_sub := v_sub + base * qty;
    v_disc := v_disc + (base - unit) * qty;
    lines := lines || jsonb_build_object('product_id', prod.id, 'name', prod.name, 'variant', vname,
      'qty', qty, 'unit_price', unit, 'base_price', base, 'image', prod.images[1]);
  end loop;

  for k in select key from jsonb_each(need) loop
    update public.products p set stock = p.stock - (need->>k)::int where p.id = k::bigint;
  end loop;

  insert into public.orders (user_id, customer_name, customer_email, customer_phone, delivery_method, address,
    payment_method, notes, items, subtotal, discount, total)
  values (auth.uid(), trim(p_customer_name), nullif(trim(p_customer_email),''), trim(p_customer_phone),
    p_delivery_method, nullif(trim(p_address),''), p_payment_method, nullif(trim(p_notes),''),
    lines, v_sub, v_disc, v_sub - v_disc)
  returning orders.id, orders.order_number into new_id, new_num;

  return query select new_id, new_num, v_sub - v_disc;
end $$;

-- ============ REVERSIÓN DE STOCK AL CANCELAR / REACTIVAR ============
create or replace function public.jg_order_status_stock() returns trigger
language plpgsql security definer set search_path = public as $$
declare it jsonb; cur int;
begin
  if new.status = old.status then return new; end if;
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    for it in select * from jsonb_array_elements(new.items) loop
      update public.products set stock = stock + (it->>'qty')::int where id = (it->>'product_id')::bigint;
    end loop;
  elsif old.status = 'cancelled' and new.status <> 'cancelled' then
    for it in select * from jsonb_array_elements(new.items) loop
      select stock into cur from public.products where id = (it->>'product_id')::bigint for update;
      if cur is null or cur < (it->>'qty')::int then
        raise exception 'No hay stock suficiente para reactivar el pedido (%)', it->>'name';
      end if;
      update public.products set stock = stock - (it->>'qty')::int where id = (it->>'product_id')::bigint;
    end loop;
  end if;
  return new;
end $$;
create trigger trg_order_status_stock before update of status on public.orders
  for each row execute function public.jg_order_status_stock();

-- ============ RLS ============
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.site_settings enable row level security;
alter table public.store_photos enable row level security;

create policy "admin_users read self or owner" on public.admin_users for select to authenticated
  using (email = lower(coalesce(auth.jwt()->>'email','')) or public.jg_is_owner());
create policy "admin_users owner insert" on public.admin_users for insert to authenticated with check (public.jg_is_owner());
create policy "admin_users owner update" on public.admin_users for update to authenticated using (public.jg_is_owner()) with check (public.jg_is_owner());
create policy "admin_users owner delete" on public.admin_users for delete to authenticated using (public.jg_is_owner());

create policy "categories public read" on public.categories for select using (true);
create policy "categories owner insert" on public.categories for insert to authenticated with check (public.jg_is_owner());
create policy "categories owner update" on public.categories for update to authenticated using (public.jg_is_owner()) with check (public.jg_is_owner());
create policy "categories owner delete" on public.categories for delete to authenticated using (public.jg_is_owner());

create policy "products public read" on public.products for select using (active or public.jg_is_staff());
create policy "products staff insert" on public.products for insert to authenticated with check (public.jg_is_staff());
create policy "products staff update" on public.products for update to authenticated using (public.jg_is_staff()) with check (public.jg_is_staff());
create policy "products owner delete" on public.products for delete to authenticated using (public.jg_is_owner());

create policy "orders own or staff read" on public.orders for select to authenticated
  using (user_id = auth.uid() or public.jg_is_staff());
create policy "orders staff update" on public.orders for update to authenticated using (public.jg_is_staff()) with check (public.jg_is_staff());
revoke insert, update, delete on public.orders from anon, authenticated;
grant update (status) on public.orders to authenticated;

create policy "settings public read" on public.site_settings for select using (true);
create policy "settings owner update" on public.site_settings for update to authenticated using (public.jg_is_owner()) with check (public.jg_is_owner());

create policy "photos public read" on public.store_photos for select using (true);
create policy "photos owner insert" on public.store_photos for insert to authenticated with check (public.jg_is_owner());
create policy "photos owner update" on public.store_photos for update to authenticated using (public.jg_is_owner()) with check (public.jg_is_owner());
create policy "photos owner delete" on public.store_photos for delete to authenticated using (public.jg_is_owner());

revoke all on function public.jg_create_order(jsonb,text,text,text,text,text,text,text) from public;
grant execute on function public.jg_create_order(jsonb,text,text,text,text,text,text,text) to anon, authenticated;
revoke execute on function public.jg_order_status_stock() from public, anon, authenticated;
revoke execute on function public.jg_protect_last_owner() from public, anon, authenticated;
revoke execute on function public.jg_touch() from public, anon, authenticated;

-- ============ STORAGE ============
insert into storage.buckets (id, name, public) values ('jg-products','jg-products', true), ('jg-site','jg-site', true)
  on conflict (id) do nothing;
create policy "jg-products staff write" on storage.objects for insert to authenticated with check (bucket_id = 'jg-products' and public.jg_is_staff());
create policy "jg-products staff update" on storage.objects for update to authenticated using (bucket_id = 'jg-products' and public.jg_is_staff());
create policy "jg-products owner delete" on storage.objects for delete to authenticated using (bucket_id = 'jg-products' and public.jg_is_staff());
create policy "jg-site owner write" on storage.objects for insert to authenticated with check (bucket_id = 'jg-site' and public.jg_is_owner());
create policy "jg-site owner update" on storage.objects for update to authenticated using (bucket_id = 'jg-site' and public.jg_is_owner());
create policy "jg-site owner delete" on storage.objects for delete to authenticated using (bucket_id = 'jg-site' and public.jg_is_owner());

-- ============ REALTIME ============
alter publication supabase_realtime add table public.orders, public.products, public.site_settings, public.store_photos;

-- ============ PRIMER DUEÑO (reemplazar email) ============
-- insert into public.admin_users (email, role) values ('tu-email@gmail.com', 'owner');
