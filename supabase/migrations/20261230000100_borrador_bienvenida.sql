-- Linkes.bio: guardar la plantilla Bienvenida al crear el perfil.
-- Requiere la activación multisitio 05-activar-multisitio.sql.
-- No modifica filas existentes ni publica páginas. Instalación idempotente.
begin;

-- No reemplazar una versión distinta de la función de alta sin revisarla.
-- La huella se calcula sobre el cuerpo sin espacios, para tolerar saltos de línea.
do $verificar$
declare
  v_funcion regprocedure := pg_catalog.to_regprocedure(
    'public.crear_sitio_con_direccion(text,text,text,text,text,text,jsonb,integer)');
  v_huella text;
  v_definer boolean;
begin
  select pg_catalog.md5(pg_catalog.regexp_replace(p.prosrc, '[[:space:]]+', '', 'g')), p.prosecdef
    into v_huella, v_definer
    from pg_catalog.pg_proc p where p.oid=v_funcion;
  if v_huella is null or v_definer is distinct from false
     or v_huella not in ('9beb488bdb16697a0e02bdfe575bed9a','697d4cf72a125525b8c3b82c101ed120') then
    raise exception 'La función de alta no coincide con la versión multisitio revisada. No se realizaron cambios.';
  end if;
end;
$verificar$;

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
    -- Este ID acaba de crearse en esta misma transacción (bloqueo por usuario
    -- y comprobación de que no existía un perfil antes de entrar a esta rama).
    -- Guardar el diseño inicial completo, pero NO crear una publicación.
    insert into public.sitio_borradores(catalogo_id,titulo,texto_boton,url_boton,bloques)
    values(v_catalogo,'Bienvenidos a mi sitio','','',$bienvenida$[
      {"id":"bienvenida-titulo","tipo":"titulo","estilo":"bienvenida-servicios","texto":"Bienvenidos a mi sitio","disenoPerfil":{"imagenGaleria":"retrato-profesional","titulosBienvenidaEditables":true}},
      {"id":"bienvenida-marca","tipo":"titulo","rol":"marca","texto":"Emely Mejia"},
      {"id":"bienvenida-descripcion","tipo":"texto","texto":"Soy diseñadora de interiores. Te ayudo a transformar tu hogar con ideas prácticas, materiales cálidos y un diseño pensado para tu forma de vivir."},
      {"id":"bienvenida-cta","tipo":"enlace","icono":"whatsapp","texto":"Solicitar cotización"},
      {"id":"bienvenida-titulo-servicios","tipo":"titulo","rol":"titulo-servicios","texto":"Nuestros servicios"},
      {"id":"bienvenida-servicio-0","tipo":"titulo","rol":"servicio","texto":"Consulta inicial","descripcionServicio":"Cuéntame qué necesitas y revisemos juntos cuál es el mejor punto de partida.","icono":"whatsapp"},
      {"id":"bienvenida-servicio-1","tipo":"titulo","rol":"servicio","texto":"Asesoría a medida","descripcionServicio":"Recibe recomendaciones concretas para avanzar según tus objetivos y presupuesto.","icono":"agenda"},
      {"id":"bienvenida-servicio-2","tipo":"titulo","rol":"servicio","texto":"Propuesta a medida","descripcionServicio":"Conoce el alcance, los plazos y el costo antes de comenzar tu proyecto.","icono":"estrella"},
      {"id":"bienvenida-servicio-3","tipo":"titulo","rol":"servicio","texto":"Seguimiento","descripcionServicio":"Resuelve tus dudas y ajusta los próximos pasos durante el proyecto.","icono":"correo"},
      {"id":"bienvenida-titulo-redes","tipo":"titulo","rol":"titulo-redes","texto":"Nuestras redes sociales"},
      {"id":"bienvenida-red-instagram","tipo":"enlace","rol":"red-social","icono":"instagram","texto":"Instagram"},
      {"id":"bienvenida-red-facebook","tipo":"enlace","rol":"red-social","icono":"facebook","texto":"Facebook"},
      {"id":"bienvenida-red-tiktok","tipo":"enlace","rol":"red-social","icono":"tiktok","texto":"TikTok"},
      {"id":"bienvenida-red-youtube","tipo":"enlace","rol":"red-social","icono":"youtube","texto":"YouTube"},
      {"id":"bienvenida-red-linkedin","tipo":"enlace","rol":"red-social","icono":"linkedin","texto":"LinkedIn"},
      {"id":"bienvenida-red-whatsapp","tipo":"enlace","rol":"red-social","icono":"whatsapp","texto":"WhatsApp"}
    ]$bienvenida$::jsonb)
    on conflict(catalogo_id) do update set
      titulo=excluded.titulo,
      texto_boton=excluded.texto_boton,
      url_boton=excluded.url_boton,
      bloques=excluded.bloques
    where sitio_borradores.bloques is null;
    if not found then raise exception 'No pudimos guardar el borrador de Bienvenida.'; end if;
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

-- Mantener los permisos del alta existente. La función sigue siendo SECURITY INVOKER.
-- No se cambian políticas RLS ni se conceden nuevos permisos.
notify pgrst, 'reload schema';
commit;
