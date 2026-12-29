-- Copia de la migración aplicada en Supabase (proyecto "tienda"). Reemplazar el correo si cambia el dueño.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
create table private.admins (email text primary key check (email = lower(email)));
insert into private.admins values ('correo-del-dueno@ejemplo.com');
create or replace function private.es_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u join private.admins a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null); $$;
revoke all on function private.es_admin() from public, anon;
grant execute on function private.es_admin() to authenticated;
create table public.products (id text primary key check (id ~ '^[A-Za-z0-9_-]{1,80}$'), data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 20000), updated_at timestamptz not null default now());
create table public.config (id text primary key check (id = 'store'), data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 20000), updated_at timestamptz not null default now());
alter table public.products enable row level security;
alter table public.config enable row level security;
revoke all on public.products, public.config from anon, authenticated;
grant select on public.products, public.config to anon, authenticated;
grant insert, update, delete on public.products, public.config to authenticated;
create policy "lectura publica" on public.products for select to anon, authenticated using (true);
create policy "alta admin" on public.products for insert to authenticated with check ((select private.es_admin()));
create policy "cambio admin" on public.products for update to authenticated using ((select private.es_admin())) with check ((select private.es_admin()));
create policy "baja admin" on public.products for delete to authenticated using ((select private.es_admin()));
create policy "lectura publica" on public.config for select to anon, authenticated using (true);
create policy "alta admin" on public.config for insert to authenticated with check ((select private.es_admin()));
create policy "cambio admin" on public.config for update to authenticated using ((select private.es_admin())) with check ((select private.es_admin()));
create or replace function public.soy_admin() returns boolean language sql stable security invoker set search_path = '' as $$ select private.es_admin(); $$;
revoke all on function public.soy_admin() from public, anon;
grant execute on function public.soy_admin() to authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('fotos', 'fotos', true, 2097152, array['image/webp','image/jpeg','image/png']);
create policy "fotos alta admin" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and (select private.es_admin()));
create policy "fotos baja admin" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and (select private.es_admin()));
create policy "fotos lista admin" on storage.objects for select to authenticated using (bucket_id = 'fotos' and (select private.es_admin()));
