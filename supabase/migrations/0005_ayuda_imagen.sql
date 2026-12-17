-- Imagen opcional en los mensajes de ayuda. Bucket privado: sube solo el servidor y lee solo el administrador.

alter table public.mensajes add column imagen text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ayuda', 'ayuda', false, 2097152, '{image/jpeg,image/png,image/webp}');

create policy ayuda_admin_lee on storage.objects for select to authenticated
  using (bucket_id = 'ayuda' and public.is_admin());
