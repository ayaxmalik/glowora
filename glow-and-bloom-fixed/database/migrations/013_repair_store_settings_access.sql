-- Restore backend-only access to store settings and persist the maintenance toggle.
-- RLS remains enabled; only the server's service_role receives these table privileges.
alter table public.store_settings
  add column if not exists maintenance_mode boolean not null default false;

grant select, insert, update, delete
  on table public.store_settings to service_role;

insert into public.store_settings (id, store_name, whatsapp, maintenance_mode)
values (1, 'Glow & Bloom', '923714333635', false)
on conflict (id) do nothing;
