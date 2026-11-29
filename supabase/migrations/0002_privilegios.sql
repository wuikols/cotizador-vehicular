-- Supabase concede todo a anon y authenticated por defecto (incluido TRUNCATE, que ignora RLS).
-- Se retira y se vuelve a conceder solo lo necesario.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

grant select on public.vehiculos, public.enchufables, public.parametros, public.utm, public.indicadores to anon, authenticated;
grant insert, update, delete on public.vehiculos, public.enchufables, public.parametros, public.utm, public.avisos to authenticated;
grant select on public.avisos, public.cargas, public.actividad, public.admins to authenticated;

grant execute on function public.replace_catalog(jsonb, text, int, text[]) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
