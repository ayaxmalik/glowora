-- Add media type to the existing product_images table so products can keep
-- multiple image and video URLs without storing file bytes in Postgres.
alter table public.product_images
  add column if not exists media_type text not null default 'image';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'product_images_media_type_check'
      and conrelid = 'public.product_images'::regclass
  ) then
    alter table public.product_images
      add constraint product_images_media_type_check
      check (media_type in ('image', 'video'));
  end if;
end $$;

-- Keep every existing single-video product working in the new gallery.
insert into public.product_images (product_id, image_url, sort_order, media_type)
select p.id, p.video_url, 0, 'video'
from public.products p
where p.video_url is not null and btrim(p.video_url) <> ''
  and not exists (
    select 1 from public.product_images pi
    where pi.product_id = p.id and pi.image_url = p.video_url and pi.media_type = 'video'
  );

create index if not exists product_images_product_type_order_idx
  on public.product_images (product_id, media_type, sort_order);
