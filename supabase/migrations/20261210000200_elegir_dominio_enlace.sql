begin;

alter table public.catalogos
  add column if not exists dominio_enlace_publico text
  check (dominio_enlace_publico in ('catalagox.com', 'linkes.bio'));

create or replace function public.crear_sitio_con_dominio(
  p_nombre text, p_pais_code text, p_slug text, p_formato text,
  p_tipo text, p_plantilla text, p_config jsonb, p_version_config integer,
  p_dominio text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_catalogo uuid;
begin
  if p_dominio is null or p_dominio not in ('catalagox.com', 'linkes.bio') then
    raise exception 'Elige un dominio válido.';
  end if;

  v_catalogo := public.crear_sitio_con_direccion(
    p_nombre, p_pais_code, p_slug, p_formato,
    p_tipo, p_plantilla, p_config, p_version_config
  );

  update public.catalogos
  set dominio_enlace_publico = p_dominio
  where id = v_catalogo and user_id = auth.uid();

  if not found then
    raise exception 'No pudimos guardar el dominio de tu sitio.';
  end if;

  return v_catalogo;
end;
$$;

revoke execute on function public.crear_sitio_con_dominio(text, text, text, text, text, text, jsonb, integer, text)
  from public, anon, authenticated;
grant execute on function public.crear_sitio_con_dominio(text, text, text, text, text, text, jsonb, integer, text)
  to authenticated;

notify pgrst, 'reload schema';
commit;
