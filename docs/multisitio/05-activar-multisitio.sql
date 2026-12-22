-- Fase 2D. Ejecutar primero en una base de ensayo con la versión 457962b.
-- Una sola transacción; conserva filas, IDs, enlaces, facturación y publicaciones.
begin;
set local lock_timeout = '8s';
lock table public.catalogos in share row exclusive mode;

-- Retirar el alta heredada de prueba gratuita, detectada en producción.
-- La función actual del formulario es crear_sitio_con_dominio.
do $$
declare
  v_legacy oid := to_regprocedure('public.completar_onboarding(text,text)');
begin
  if v_legacy is null then
    raise exception 'No se encuentra la función heredada del diagnóstico.';
  end if;
  if exists (
    select 1 from pg_proc p
    where p.oid <> v_legacy
      and p.prokind in ('f','p')
      and p.prosrc ilike '%completar_onboarding%'
  ) or exists (
    select 1 from pg_depend d
    where d.refclassid = 'pg_proc'::regclass
      and d.refobjid = v_legacy and d.deptype = 'n'
  ) then
    raise exception 'Otra función u objeto usa completar_onboarding; revisar antes de continuar.';
  end if;
end;
$$;

create or replace function public.completar_onboarding(
  p_nombre text, p_pais_code text
)
returns public.catalogos
language plpgsql security invoker set search_path = ''
as $$
begin
  raise exception using errcode = '0A000',
    message = 'Este proceso de alta está retirado. Usa el formulario actual de Linkes.bio.';
end;
$$;

revoke all on function public.completar_onboarding(text,text)
from public, anon, authenticated, service_role;

do $$
begin
  if exists (
    select 1 from (values ('anon'),('authenticated'),('service_role')) r(rol)
    where has_function_privilege(
      r.rol::name, 'public.completar_onboarding(text,text)', 'EXECUTE'
    )
  ) then
    raise exception 'La función antigua conserva permisos heredados; revisión necesaria.';
  end if;
end;
$$;

-- Comprobaciones de seguridad y esquema antes de modificar el índice.
do $$
declare otras text;
begin
  if not exists (
    select 1 from pg_trigger where tgrelid='public.catalogos'::regclass
      and tgname='linkes_proteger_facturacion' and tgenabled='O'
  ) or exists (
    select 1 from (values ('anon'),('authenticated')) r(rol)
    cross join (values ('stripe_customer_id'),('stripe_subscription_id'),
      ('stripe_price_id'),('bloqueo_alta_tienda')) c(columna)
    where has_column_privilege(r.rol::name,'public.catalogos',c.columna::text,'SELECT')
  ) then
    raise exception 'Primero aplica y verifica la fase 2B de seguridad.';
  end if;

  if not exists (
    select 1 from pg_index i
    where i.indexrelid=to_regclass('public.unique_catalogo_por_usuario')
      and i.indrelid='public.catalogos'::regclass and i.indisunique
      and i.indisvalid and i.indnkeyatts=1 and i.indpred is null
      and pg_get_indexdef(i.indexrelid,1,true)='user_id'
  ) then
    raise exception 'El índice original no coincide con el diagnóstico.';
  end if;
  if exists (
    select 1 from public.catalogos
    where tipo_sitio is null or tipo_sitio not in ('pagina_web','tienda')
  ) or exists (
    select 1 from public.catalogos group by user_id,tipo_sitio having count(*)>1
  ) then
    raise exception 'Hay sitios incompatibles o duplicados; se cancela la migración.';
  end if;
  select string_agg(p.proname,', ') into otras
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.prokind='f'
    and p.proname not in ('crear_pagina_en_catalogos','crear_tienda_con_plantilla')
    and p.prosrc ~* 'catalogos'
    and p.prosrc ~* 'on[[:space:]]+conflict[[:space:]]*[(][[:space:]]*user_id[[:space:]]*[)]';
  if otras is not null then
    raise exception 'Revisar otras funciones que usan ON CONFLICT por usuario: %',otras;
  end if;
end;
$$;

-- Crear la garantía nueva ANTES de retirar la antigua.
create unique index catalogos_usuario_tipo_unico on public.catalogos(user_id,tipo_sitio);

create or replace function public.crear_pagina_en_catalogos(p_nombre text,p_pais_code text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
  v_usuario uuid := auth.uid();
  v_nombre text := btrim(p_nombre);
  v_pais text := upper(btrim(p_pais_code));
  v_sitio uuid;
begin
  if v_usuario is null then raise exception 'Debes iniciar sesión.'; end if;
  if v_nombre is null or char_length(v_nombre) not between 3 and 80 then
    raise exception 'El nombre debe tener entre 3 y 80 caracteres.';
  end if;
  if v_pais is null or v_pais !~ '^[A-Z]{2}$' then
    raise exception 'Selecciona un país válido.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_usuario::text,0));

  insert into public.catalogos(user_id,nombre,pais_code,tipo_sitio,suscripcion_activa,plan_vence_el)
  values(v_usuario,v_nombre,v_pais,'pagina_web',false,null)
  on conflict(user_id,tipo_sitio) do nothing returning id into v_sitio;

  if v_sitio is null then
    select id into strict v_sitio from public.catalogos
    where user_id=v_usuario and tipo_sitio='pagina_web';
  end if;
  return v_sitio;
end;
$$;

create or replace function public.crear_pagina_con_plantilla(p_nombre text,p_pais_code text,p_plantilla text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
  v_usuario uuid := auth.uid();
  v_catalogo uuid;
  v_bloques jsonb;
begin
  if v_usuario is null then raise exception 'Debes iniciar sesión.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_usuario::text,0));
  if exists(select 1 from public.catalogos where user_id=v_usuario and tipo_sitio='pagina_web') then
    raise exception 'Ya tienes un perfil en esta cuenta.';
  end if;

  select bloques into v_bloques from public.plantillas_pagina
  where id=p_plantilla and activa;
  if v_bloques is null then raise exception 'La plantilla ya no está disponible.'; end if;

  v_catalogo := public.crear_pagina_en_catalogos(p_nombre,p_pais_code);
  v_bloques := pg_catalog.jsonb_set(v_bloques,'{0,texto}',pg_catalog.to_jsonb(btrim(p_nombre)),false);
  insert into public.sitio_borradores(catalogo_id,titulo,texto_boton,url_boton,bloques)
  values(v_catalogo,btrim(p_nombre),'','',v_bloques)
  on conflict(catalogo_id) do update set bloques=excluded.bloques
  where sitio_borradores.bloques is null;
  if not found then raise exception 'El sitio ya tiene un borrador con bloques.'; end if;
  return v_catalogo;
end;
$$;

create or replace function public.crear_tienda_con_plantilla(
  p_nombre text,p_pais_code text,p_plantilla text,p_config jsonb,p_version_config integer
)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
  v_usuario uuid := auth.uid();
  v_nombre text := btrim(p_nombre);
  v_pais text := upper(btrim(p_pais_code));
  v_catalogo uuid;
begin
  if v_usuario is null then raise exception 'Debes iniciar sesión.'; end if;
  if v_nombre is null or char_length(v_nombre) not between 3 and 80 then
    raise exception 'El nombre debe tener entre 3 y 80 caracteres.';
  end if;
  if v_pais is null or v_pais !~ '^[A-Z]{2}$' then
    raise exception 'Selecciona un país válido.';
  end if;
  if p_plantilla is null or p_plantilla not in ('clasica','moderna')
    or jsonb_typeof(p_config) is distinct from 'object'
    or octet_length(p_config::text)>65536
    or p_version_config is null or p_version_config<1 then
    raise exception 'La plantilla seleccionada no está disponible.';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_usuario::text,0));
  insert into public.catalogos(
    user_id,nombre,pais_code,tipo_sitio,plan_vence_el,subscription_status,suscripcion_activa,pago_inicial_pendiente
  )
  values(v_usuario,v_nombre,v_pais,'tienda',null,'incomplete',false,true)
  on conflict(user_id,tipo_sitio) do nothing returning id into v_catalogo;

  if v_catalogo is null then
    raise exception using errcode='23505', message='Ya tienes una tienda en esta cuenta.';
  end if;

  insert into public.categorias(user_id,catalogo_id,nombre)
  select v_usuario,v_catalogo,'General'
  where not exists(select 1 from public.categorias where catalogo_id=v_catalogo);

  update public.tienda_diseno_borrador
    set plantilla=p_plantilla,config=p_config,version_config=p_version_config
    where catalogo_id=v_catalogo;
  if not found then raise exception 'No pudimos preparar el borrador de la tienda.'; end if;
  return v_catalogo;
end;
$$;

create or replace function public.crear_sitio_con_direccion(
  p_nombre text,p_pais_code text,p_slug text,p_formato text,p_tipo text,
  p_plantilla text,p_config jsonb,p_version_config integer
)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
  v_usuario uuid := auth.uid();
  v_catalogo uuid;
  v_slug_guardado text;
begin
  if v_usuario is null then raise exception 'Debes iniciar sesión.'; end if;
  if p_tipo is null or p_tipo not in ('pagina_web','tienda') then
    raise exception 'Elige un tipo de sitio válido.';
  end if;
  if p_slug is null or char_length(p_slug) not between 3 and 63
    or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    or p_slug in (
      'api','auth','categorias','configuracion','contacto','crear-pagina-web',
      'dashboard','demo-plantillas','elegir-plantilla','facturacion','inicio-linkes',
      'onboarding','panel-web','plantilla-demo','preview-catalogo','preview-editor',
      'privacidad','sobre-nosotros','suscripcion','terminos','perfil',
      'www','mail','smtp','imap','ftp','ns1','ns2','autodiscover'
    ) then raise exception 'Elige otro nombre de usuario para tu dirección.'; end if;
  if p_formato is null or p_formato not in ('ruta','subdominio') then
    raise exception 'Elige un formato de dirección válido.';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_usuario::text,0));
  if exists(select 1 from public.catalogos where user_id=v_usuario and tipo_sitio=p_tipo) then
    raise exception 'Ya tienes un sitio de este tipo en la cuenta.';
  end if;

  if p_tipo='tienda' then
    v_catalogo := public.crear_tienda_con_plantilla(p_nombre,p_pais_code,p_plantilla,p_config,p_version_config);
  elsif p_plantilla='bienvenida' then
    v_catalogo := public.crear_pagina_en_catalogos(p_nombre,p_pais_code);
  else
    v_catalogo := public.crear_pagina_con_plantilla(p_nombre,p_pais_code,p_plantilla);
  end if;

  begin
    update public.catalogos set slug=p_slug,formato_enlace_publico=p_formato
    where id=v_catalogo and user_id=v_usuario and tipo_sitio=p_tipo
    returning slug into v_slug_guardado;
  exception when unique_violation then
    raise exception 'Ese nombre de usuario ya está en uso. Prueba otro.';
  end;
  if v_slug_guardado is distinct from p_slug then
    raise exception 'No pudimos guardar esa dirección.';
  end if;
  return v_catalogo;
end;
$$;

-- Preservar el wrapper crear_sitio_con_dominio existente: ya utiliza el ID devuelto.
-- Mantener las funciones de alta restringidas a sesiones autenticadas.
revoke execute on function public.crear_pagina_en_catalogos(text,text),
  public.crear_pagina_con_plantilla(text,text,text),
  public.crear_tienda_con_plantilla(text,text,text,jsonb,integer),
  public.crear_sitio_con_direccion(text,text,text,text,text,text,jsonb,integer)
  from public,anon;
grant execute on function public.crear_pagina_en_catalogos(text,text),
  public.crear_pagina_con_plantilla(text,text,text),
  public.crear_tienda_con_plantilla(text,text,text,jsonb,integer),
  public.crear_sitio_con_direccion(text,text,text,text,text,text,jsonb,integer)
  to authenticated;

-- Los productos y categorías escritos desde el navegador deben pertenecer
-- a la tienda del usuario y no al perfil ni a la tienda de otra persona.
create policy linkes_categorias_tienda_insert on public.categorias
as restrictive for insert to authenticated with check (
  categorias.user_id=(select auth.uid()) and exists(
    select 1 from public.catalogos c
    where c.id=categorias.catalogo_id and c.user_id=(select auth.uid()) and c.tipo_sitio='tienda'
  )
);
create policy linkes_categorias_tienda_update on public.categorias
as restrictive for update to authenticated using (
  categorias.user_id=(select auth.uid()) and exists(
    select 1 from public.catalogos c
    where c.id=categorias.catalogo_id and c.user_id=(select auth.uid()) and c.tipo_sitio='tienda'
  )
) with check (
  categorias.user_id=(select auth.uid()) and exists(
    select 1 from public.catalogos c
    where c.id=categorias.catalogo_id and c.user_id=(select auth.uid()) and c.tipo_sitio='tienda'
  )
);
create policy linkes_productos_tienda_insert on public.productos
as restrictive for insert to authenticated with check (
  productos.user_id=(select auth.uid()) and exists(
    select 1 from public.catalogos c
    where c.id=productos.catalogo_id and c.user_id=(select auth.uid()) and c.tipo_sitio='tienda'
  ) and (productos.categoria_id is null or exists(
    select 1 from public.categorias ca
    where ca.id=productos.categoria_id and ca.catalogo_id=productos.catalogo_id and ca.user_id=(select auth.uid())
  ))
);
create policy linkes_productos_tienda_update on public.productos
as restrictive for update to authenticated using (
  productos.user_id=(select auth.uid()) and exists(
    select 1 from public.catalogos c
    where c.id=productos.catalogo_id and c.user_id=(select auth.uid()) and c.tipo_sitio='tienda'
  )
) with check (
  productos.user_id=(select auth.uid()) and exists(
    select 1 from public.catalogos c
    where c.id=productos.catalogo_id and c.user_id=(select auth.uid()) and c.tipo_sitio='tienda'
  ) and (productos.categoria_id is null or exists(
    select 1 from public.categorias ca
    where ca.id=productos.categoria_id and ca.catalogo_id=productos.catalogo_id and ca.user_id=(select auth.uid())
  ))
);

-- Solo al final retirar el índice antiguo y activar la creación adicional.
drop index public.unique_catalogo_por_usuario;
create or replace function public.linkes_multisitio_activo()
returns boolean language sql stable security invoker set search_path='' as $$
  select true;
$$;
revoke all on function public.linkes_multisitio_activo() from public,anon;
grant execute on function public.linkes_multisitio_activo() to authenticated;
notify pgrst,'reload schema';
commit;
