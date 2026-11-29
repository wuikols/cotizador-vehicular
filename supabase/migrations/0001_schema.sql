-- Cotizador vehicular: lectura pública del catálogo y parámetros; escritura solo del administrador.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

create table public.vehiculos (
  cit text primary key check (cit <> ''),
  marca text not null,
  tipo text not null,
  modelo text not null,
  tipo_ley text not null,
  carga_kg numeric,
  asientos numeric,
  nox numeric,
  rendimiento numeric,
  vigencia date
);

create table public.enchufables (cit text primary key);

create table public.parametros (
  id int primary key default 1 check (id = 1),
  inscripcion int not null check (inscripcion >= 0),
  soap_auto int not null check (soap_auto >= 0),
  soap_camioneta int not null check (soap_camioneta >= 0),
  soap_furgon int not null check (soap_furgon >= 0),
  tag int not null check (tag >= 0),
  gastos_adm int not null check (gastos_adm >= 0),
  actualizado_en timestamptz not null default now()
);

create table public.utm (
  mes text primary key check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  valor int not null check (valor > 0),
  fuente text not null,
  actualizado_en timestamptz not null default now()
);

create table public.indicadores (
  codigo text primary key,
  valor numeric not null,
  fecha date not null
);

create table public.cargas (
  id bigint generated always as identity primary key,
  creado_en timestamptz not null default now(),
  user_id uuid,
  archivo text not null,
  filas int not null,
  rechazadas int not null
);

create table public.avisos (
  id bigint generated always as identity primary key,
  creado_en timestamptz not null default now(),
  mes text,
  mensaje text not null,
  resuelto boolean not null default false
);

create table public.actividad (
  dia date not null,
  sesion uuid not null,
  cit text not null default '',
  precio bigint,
  ciudad text,
  visto_en timestamptz not null default now(),
  primary key (dia, sesion, cit)
);

alter table public.admins enable row level security;
alter table public.vehiculos enable row level security;
alter table public.enchufables enable row level security;
alter table public.parametros enable row level security;
alter table public.utm enable row level security;
alter table public.indicadores enable row level security;
alter table public.cargas enable row level security;
alter table public.avisos enable row level security;
alter table public.actividad enable row level security;

-- Lectura pública
create policy lectura on public.vehiculos for select using (true);
create policy lectura on public.enchufables for select using (true);
create policy lectura on public.parametros for select using (true);
create policy lectura on public.utm for select using (true);
create policy lectura on public.indicadores for select using (true);

-- Escritura solo del administrador
create policy admin on public.vehiculos for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin on public.enchufables for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin on public.parametros for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin on public.utm for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin on public.avisos for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_lee on public.cargas for select to authenticated using (public.is_admin());
create policy admin_lee on public.actividad for select to authenticated using (public.is_admin());
create policy propio on public.admins for select to authenticated using (user_id = (select auth.uid()));

grant select on public.vehiculos, public.enchufables, public.parametros, public.utm, public.indicadores to anon, authenticated;
grant insert, update, delete on public.vehiculos, public.enchufables, public.parametros, public.utm, public.avisos to authenticated;
grant select on public.avisos, public.cargas, public.actividad, public.admins to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Reemplaza el catálogo completo en una sola transacción: si una fila falla, queda el anterior.
create or replace function public.replace_catalog(rows jsonb, archivo text, rechazadas int, enchufables_iniciales text[] default '{}')
returns int
language plpgsql security definer set search_path = '' as $$
declare
  total int;
begin
  if not public.is_admin() then
    raise exception 'solo el administrador puede cargar vehículos';
  end if;
  if jsonb_array_length(rows) = 0 then
    raise exception 'el archivo no trae vehículos';
  end if;

  delete from public.vehiculos where true;
  insert into public.vehiculos (cit, marca, tipo, modelo, tipo_ley, carga_kg, asientos, nox, rendimiento, vigencia)
  select r.cit, r.marca, r.tipo, r.modelo, r."tipoLey", r."cargaKg", r.asientos, r.nox, r.rendimiento, r.vigencia
  from jsonb_to_recordset(rows) as r(
    cit text, marca text, tipo text, modelo text, "tipoLey" text,
    "cargaKg" numeric, asientos numeric, nox numeric, rendimiento numeric, vigencia date
  );
  get diagnostics total = row_count;

  -- Las marcas de enchufables del administrador se conservan; solo se siembran la primera vez.
  if not exists (select 1 from public.enchufables) then
    insert into public.enchufables (cit) select unnest(enchufables_iniciales) on conflict do nothing;
  end if;

  insert into public.cargas (user_id, archivo, filas, rechazadas)
  values ((select auth.uid()), archivo, total, rechazadas);
  return total;
end;
$$;

revoke all on function public.replace_catalog(jsonb, text, int, text[]) from public, anon;
grant execute on function public.replace_catalog(jsonb, text, int, text[]) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
