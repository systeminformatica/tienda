-- Trabajos realizados: lectura pública, escritura solo del dueño
create table public.works (id text primary key check (id ~ '^[A-Za-z0-9_-]{1,80}$'), data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 20000), updated_at timestamptz not null default now());
alter table public.works enable row level security;
revoke all on public.works from anon, authenticated;
grant select on public.works to anon, authenticated;
grant insert, update, delete on public.works to authenticated;
create policy "lectura publica" on public.works for select to anon, authenticated using (true);
create policy "alta admin" on public.works for insert to authenticated with check ((select private.es_admin()));
create policy "cambio admin" on public.works for update to authenticated using ((select private.es_admin())) with check ((select private.es_admin()));
create policy "baja admin" on public.works for delete to authenticated using ((select private.es_admin()));
