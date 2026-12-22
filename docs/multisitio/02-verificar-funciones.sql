-- Diagnóstico final ANTES de abrir el sistema a dos sitios por usuario.
-- Solo SELECT, no cambia funciones, filas, permisos ni restricciones.
-- Devuelve definiciones de funciones y privilegios efectivos, no datos de clientes.
-- Revisa que las definiciones no incluyan valores sensibles antes de compartirlas.
WITH funciones AS (
  SELECT p.proname AS nombre, pg_get_function_identity_arguments(p.oid) AS argumentos,
         pg_get_functiondef(p.oid) AS definicion, p.prosecdef AS security_definer
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.prokind = 'f'
    AND p.proname IN (
      'crear_pagina_en_catalogos','crear_tienda_con_plantilla',
      'crear_sitio_con_direccion','crear_sitio_con_dominio',
      'inicializar_diseno_tienda','sincronizar_slug_sitio',
      'catalogo_slug_trigger','proteger_pago_inicial_tienda',
      'proteger_bloqueo_alta_tienda','publicar_bienvenida',
      'obtener_bloques_publicados','catalogo_con_acceso_gratis',
      'resumen_perfil_plus','perfil_plus_publico','registrar_evento_perfil_plus',
      'publicar_diseno_tienda','publicar_diseno_tienda_version'
    )
), privilegios_catalogos AS (
  SELECT c.column_name AS columna, r.rol,
    has_column_privilege(r.rol::name, 'public.catalogos', c.column_name::text, 'SELECT') AS puede_leer,
    has_column_privilege(r.rol::name, 'public.catalogos', c.column_name::text, 'INSERT') AS puede_insertar,
    has_column_privilege(r.rol::name, 'public.catalogos', c.column_name::text, 'UPDATE') AS puede_actualizar
  FROM information_schema.columns c
  CROSS JOIN (VALUES ('anon'),('authenticated')) AS r(rol)
  WHERE c.table_schema='public' AND c.table_name='catalogos'
), privilegios_tablas AS (
  SELECT t.tabla,r.rol,
    has_table_privilege(r.rol::name, 'public.'||t.tabla, 'SELECT') AS puede_leer,
    has_table_privilege(r.rol::name, 'public.'||t.tabla, 'INSERT') AS puede_insertar,
    has_table_privilege(r.rol::name, 'public.'||t.tabla, 'UPDATE') AS puede_actualizar,
    has_table_privilege(r.rol::name, 'public.'||t.tabla, 'DELETE') AS puede_eliminar
  FROM (VALUES ('catalogos'),('estadisticas'),('productos'),('categorias'),('pedidos'),
               ('perfil_plus'),('perfil_plus_eventos'),('perfil_plus_cortesias')) AS t(tabla)
  CROSS JOIN (VALUES ('anon'),('authenticated')) AS r(rol)
), integridad AS (
  SELECT
    (SELECT count(*) FROM public.productos p JOIN public.catalogos c ON c.id=p.catalogo_id
      WHERE p.user_id<>c.user_id OR c.tipo_sitio<>'tienda') AS productos_fuera_de_tienda,
    (SELECT count(*) FROM public.categorias p JOIN public.catalogos c ON c.id=p.catalogo_id
      WHERE p.user_id<>c.user_id OR c.tipo_sitio<>'tienda') AS categorias_fuera_de_tienda,
    (SELECT count(*) FROM public.productos p JOIN public.categorias c ON c.id=p.categoria_id
      WHERE p.catalogo_id<>c.catalogo_id) AS productos_en_categoria_de_otro_sitio,
    (SELECT count(*) FROM public.perfil_plus p JOIN public.catalogos c ON c.id=p.catalogo_id
      WHERE c.tipo_sitio<>'pagina_web') AS plus_fuera_de_perfil,
    (SELECT count(*) FROM public.estadisticas e WHERE e.user_id IS NULL) AS estadisticas_sin_usuario,
    (SELECT count(*) FROM (SELECT stripe_customer_id FROM public.catalogos
      WHERE stripe_customer_id IS NOT NULL GROUP BY stripe_customer_id HAVING count(*)>1) d) AS clientes_stripe_duplicados,
    (SELECT count(*) FROM (SELECT stripe_subscription_id FROM public.catalogos
      WHERE stripe_subscription_id IS NOT NULL GROUP BY stripe_subscription_id HAVING count(*)>1) d) AS suscripciones_stripe_duplicadas
)
SELECT jsonb_pretty(jsonb_build_object(
  'funciones',(SELECT coalesce(jsonb_agg(to_jsonb(f)),'[]'::jsonb) FROM funciones f),
  'privilegios_catalogos',(SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) FROM privilegios_catalogos p),
  'privilegios_tablas',(SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) FROM privilegios_tablas t),
  'integridad',(SELECT to_jsonb(i) FROM integridad i)
)) AS diagnostico;
