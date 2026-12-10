begin;

-- Reutiliza el índice único de slug si la base ya lo tiene.
do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_index as i
    join pg_catalog.pg_attribute as a
      on a.attrelid = i.indrelid and a.attnum = i.indkey[0]
    where i.indrelid = 'public.catalogos'::regclass
      and a.attname = 'slug'
      and i.indisunique and i.indisvalid and i.indnkeyatts = 1
      and i.indpred is null
  ) then
    create unique index catalogos_direccion_slug_uidx on public.catalogos (slug);
  end if;
end;
$$;

create or replace function public.crear_sitio_con_direccion(
  p_nombre text, p_pais_code text, p_slug text, p_formato text,
  p_tipo text, p_plantilla text, p_config jsonb, p_version_config integer
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_usuario uuid := auth.uid();
  v_catalogo uuid;
  v_slug_guardado text;
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  if p_slug is null or char_length(p_slug) not between 3 and 63
     or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or p_slug in (
       'api', 'auth', 'categorias', 'configuracion', 'contacto', 'crear-pagina-web',
       'dashboard', 'demo-plantillas', 'elegir-plantilla', 'facturacion', 'inicio-linkes',
       'onboarding', 'panel-web', 'plantilla-demo', 'preview-catalogo', 'preview-editor',
       'privacidad', 'sobre-nosotros', 'suscripcion', 'terminos',
       'www', 'mail', 'smtp', 'imap', 'ftp', 'ns1', 'ns2', 'autodiscover'
     ) then
    raise exception 'Elige otro nombre de usuario para tu dirección.';
  end if;

  if p_formato is null or p_formato not in ('ruta', 'subdominio') then
    raise exception 'Elige un formato de dirección válido.';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_usuario::text, 0));
  if exists (select 1 from public.catalogos where user_id = v_usuario) then
    raise exception 'Ya existe un sitio asociado con esta cuenta.';
  end if;

  if p_tipo = 'tienda' then
    v_catalogo := public.crear_tienda_con_plantilla(
      p_nombre, p_pais_code, p_plantilla, p_config, p_version_config
    );
  elsif p_tipo = 'pagina_web' and p_plantilla = 'bienvenida' then
    perform public.crear_pagina_en_catalogos(p_nombre, p_pais_code);
    select id into strict v_catalogo from public.catalogos where user_id = v_usuario;
  elsif p_tipo = 'pagina_web' then
    v_catalogo := public.crear_pagina_con_plantilla(p_nombre, p_pais_code, p_plantilla);
  else
    raise exception 'Elige una plantilla válida.';
  end if;

  begin
    update public.catalogos
    set slug = p_slug, formato_enlace_publico = p_formato
    where id = v_catalogo and user_id = v_usuario
    returning slug into v_slug_guardado;
  exception when unique_violation then
    raise exception 'Ese nombre de usuario ya está en uso. Prueba otro.';
  end;

  if v_slug_guardado is distinct from p_slug then
    raise exception 'No pudimos guardar esa dirección. Prueba con otro nombre.';
  end if;

  return v_catalogo;
end;
$$;

revoke execute on function public.crear_sitio_con_direccion(text, text, text, text, text, text, jsonb, integer)
  from public, anon, authenticated;
grant execute on function public.crear_sitio_con_direccion(text, text, text, text, text, text, jsonb, integer)
  to authenticated;

notify pgrst, 'reload schema';
commit;
