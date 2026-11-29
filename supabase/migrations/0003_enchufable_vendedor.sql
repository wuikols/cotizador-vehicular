-- El vendedor indica si el vehículo se enchufa: ya no se guardan marcas.
-- El catálogo lleva un número de versión para que la CDN nunca entregue datos antiguos.

alter table public.parametros add column catalogo_version bigint not null default 1;

drop function public.replace_catalog(jsonb, text, int, text[]);
drop table public.enchufables;

-- Reemplaza el catálogo completo en una sola transacción: si una fila falla, queda el anterior.
create function public.replace_catalog(rows jsonb, archivo text, rechazadas int)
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

  update public.parametros set catalogo_version = catalogo_version + 1 where id = 1;
  insert into public.cargas (user_id, archivo, filas, rechazadas)
  values ((select auth.uid()), archivo, total, rechazadas);
  return total;
end;
$$;

revoke all on function public.replace_catalog(jsonb, text, int) from public, anon;
grant execute on function public.replace_catalog(jsonb, text, int) to authenticated;
