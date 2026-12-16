-- =============================================================================
-- Confecciones Luna Azul - Esquema de Base de Datos y Seguridad (Supabase)
-- Script idempotente y no destructivo (no elimina datos ni tablas existentes).
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Administradores autorizados y funcion is_admin()
-- -----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Revocar explicitamente privilegios de escritura desde clientes; solo SELECT a authenticated (limitado por RLS)
revoke all on table public.admin_users from public, anon, authenticated;
revoke insert, update, delete on table public.admin_users from anon, authenticated;
grant select on table public.admin_users to authenticated;

-- Cada usuario autenticado solo puede consultar su propio registro (sin escritura desde cliente)
drop policy if exists "Admins can read own admin record" on public.admin_users;
create policy "Admins can read own admin record"
on public.admin_users for select
to authenticated
using (auth.uid() = user_id);

-- Verifica de forma segura si el usuario autenticado actual es un administrador activo
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.user_id = auth.uid()
      and au.is_active = true
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. Tabla de Categorias (mantiene las 3 categorias iniciales)
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.categories (name, slug, sort_order)
values
  ('Chaquetas de graduación', 'chaquetas-de-graduacion', 1),
  ('Dotaciones empresariales', 'dotaciones-empresariales', 2),
  ('Confecciones personalizadas', 'confecciones-personalizadas', 3)
on conflict (slug) do update
  set name = excluded.name,
      sort_order = excluded.sort_order;

-- -----------------------------------------------------------------------------
-- 3. Tabla de Productos (Sin precios, conserva todos los campos actuales)
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null check (char_length(trim(name)) >= 2),
  description text not null default '',
  features text[] not null default '{}',
  sample_type text not null check (sample_type in ('real_work', 'inspiration_model')),
  is_published boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_published on public.products (is_published, created_at desc);
create index if not exists idx_products_category on public.products (category_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
before update on public.products
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Tabla de Fotografias de Productos (Maximo 5 por producto con bloqueo concurrente)
-- -----------------------------------------------------------------------------
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  is_primary boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images (product_id, display_order asc);
create unique index if not exists idx_product_images_one_primary
on public.product_images (product_id)
where is_primary = true;

create or replace function public.enforce_max_five_product_images()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  existing_count integer;
begin
  -- Permitir actualizaciones sobre una fotografia existente si conserva el mismo product_id
  if tg_op = 'UPDATE' and new.product_id is not distinct from old.product_id then
    return new;
  end if;

  -- Bloquea la fila del producto padre durante la transaccion para serializar inserciones o cambios de producto simultaneos
  perform 1
  from public.products
  where id = new.product_id
  for update;

  select count(*) into existing_count
  from public.product_images
  where product_id = new.product_id;

  if existing_count >= 5 then
    raise exception 'Cada producto puede tener un maximo de 5 fotografias.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_max_five_product_images on public.product_images;
create trigger trg_max_five_product_images
before insert or update of product_id on public.product_images
for each row execute function public.enforce_max_five_product_images();

-- Seleccion atomica de fotografia principal (bloquea el producto y ejecuta en una sola transaccion)
create or replace function public.set_primary_product_photo(
  p_product_id uuid,
  p_image_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'No autorizado: solo un administrador puede modificar la fotografia principal.'
      using errcode = 'insufficient_privilege';
  end if;

  -- Bloquea la fila del producto padre para serializar cambios concurrentes sobre sus fotos
  perform 1
  from public.products
  where id = p_product_id
  for update;

  if not found then
    raise exception 'El producto especificado no existe.'
      using errcode = 'no_data_found';
  end if;

  -- Verifica que la fotografia pertenezca al producto
  perform 1
  from public.product_images
  where id = p_image_id
    and product_id = p_product_id;

  if not found then
    raise exception 'La fotografia seleccionada no pertenece a este producto.'
      using errcode = 'no_data_found';
  end if;

  -- 1. Desmarcar primero la fotografia principal anterior para evitar conflictos con idx_product_images_one_primary
  update public.product_images
  set is_primary = false
  where product_id = p_product_id
    and id <> p_image_id
    and is_primary = true;

  -- 2. Marcar la fotografia seleccionada como principal dentro de la misma transaccion
  update public.product_images
  set is_primary = true
  where id = p_image_id
    and product_id = p_product_id
    and is_primary is distinct from true;
end;
$$;

revoke all on function public.set_primary_product_photo(uuid, uuid) from public, anon;
grant execute on function public.set_primary_product_photo(uuid, uuid) to authenticated;

-- =============================================================================
-- 5. Permisos SQL y Row Level Security (RLS)
-- Lectura publica: solo categorias y productos publicados (+ sus fotografias).
-- Escritura y gestion total: exclusivamente administradores en public.admin_users.
-- =============================================================================

revoke all on table public.categories, public.products, public.product_images
from public, anon, authenticated;

grant select on public.categories, public.products, public.product_images
to anon, authenticated;

grant insert, update, delete
on public.categories, public.products, public.product_images
to authenticated;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;

-- Categorias
drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
on public.categories for select
to anon, authenticated
using (true);

drop policy if exists "Authenticated admin manages categories" on public.categories;
drop policy if exists "Admins can insert categories" on public.categories;
create policy "Admins can insert categories"
on public.categories for insert
to authenticated
with check (public.is_admin());

drop policy if exists "Admins can update categories" on public.categories;
create policy "Admins can update categories"
on public.categories for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can delete categories" on public.categories;
create policy "Admins can delete categories"
on public.categories for delete
to authenticated
using (public.is_admin());

-- Productos
drop policy if exists "Public can read published products" on public.products;
create policy "Public can read published products"
on public.products for select
to anon, authenticated
using (is_published = true);

drop policy if exists "Authenticated admin reads all products" on public.products;
drop policy if exists "Admins can read all products" on public.products;
create policy "Admins can read all products"
on public.products for select
to authenticated
using (public.is_admin());

drop policy if exists "Authenticated admin inserts products" on public.products;
drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
on public.products for insert
to authenticated
with check (public.is_admin());

drop policy if exists "Authenticated admin updates products" on public.products;
drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
on public.products for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Authenticated admin deletes products" on public.products;
drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
on public.products for delete
to authenticated
using (public.is_admin());

-- Fotografias de productos
drop policy if exists "Public can read published product images" on public.product_images;
create policy "Public can read published product images"
on public.product_images for select
to anon, authenticated
using (
  exists (
    select 1
    from public.products p
    where p.id = product_id and p.is_published = true
  )
);

drop policy if exists "Authenticated admin manages product images" on public.product_images;
drop policy if exists "Admins can read all product images" on public.product_images;
create policy "Admins can read all product images"
on public.product_images for select
to authenticated
using (public.is_admin());

drop policy if exists "Admins can insert product images" on public.product_images;
create policy "Admins can insert product images"
on public.product_images for insert
to authenticated
with check (public.is_admin());

drop policy if exists "Admins can update product images" on public.product_images;
create policy "Admins can update product images"
on public.product_images for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can delete product images" on public.product_images;
create policy "Admins can delete product images"
on public.product_images for delete
to authenticated
using (public.is_admin());

-- =============================================================================
-- 6. Supabase Storage Bucket: product-images
-- Publico para lectura; escritura restringida exclusivamente a administradores.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public read product images bucket" on storage.objects;
create policy "Public read product images bucket"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "Authenticated admin uploads product images" on storage.objects;
drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Authenticated admin updates product images" on storage.objects;
drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images"
on storage.objects for update
to authenticated
using (bucket_id = 'product-images' and public.is_admin())
with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Authenticated admin deletes product images" on storage.objects;
drop policy if exists "Admins delete product images" on storage.objects;
create policy "Admins delete product images"
on storage.objects for delete
to authenticated
using (bucket_id = 'product-images' and public.is_admin());
