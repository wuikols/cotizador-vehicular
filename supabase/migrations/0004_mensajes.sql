-- Mensajes del botón de ayuda. Los inserta el servidor; solo el administrador los lee y los marca resueltos.

create table public.mensajes (
  id bigint generated always as identity primary key,
  creado_en timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 1 and 80),
  contacto text not null check (char_length(contacto) between 1 and 120),
  mensaje text not null check (char_length(mensaje) between 1 and 2000),
  resuelto boolean not null default false
);

alter table public.mensajes enable row level security;

create policy admin_lee on public.mensajes for select to authenticated using (public.is_admin());
create policy admin_resuelve on public.mensajes for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.mensajes from anon, authenticated;
revoke all on sequence public.mensajes_id_seq from anon, authenticated;
grant select, update (resuelto) on public.mensajes to authenticated;
grant all on public.mensajes to service_role;
grant usage, select on sequence public.mensajes_id_seq to service_role;
