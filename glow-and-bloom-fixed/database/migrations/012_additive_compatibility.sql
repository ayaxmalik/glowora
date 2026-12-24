-- Safe additive compatibility migration for the existing Glow & Bloom schema.
-- Already applied to the production Supabase project for this release.
alter table public.products
  add column if not exists sku text,
  add column if not exists short_description text,
  add column if not exists discount_percent numeric(5,2) not null default 0,
  add column if not exists is_new boolean not null default false,
  add column if not exists best_seller boolean not null default false;

alter table public.categories
  add column if not exists description text,
  add column if not exists active boolean not null default true;

create index if not exists products_published_created_at_idx
  on public.products (is_published, created_at desc);
create index if not exists products_category_id_idx
  on public.products (category_id);
