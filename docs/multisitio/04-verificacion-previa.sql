-- Solo lectura: confirma seguridad y obtiene la función de alta pendiente de revisar.
select jsonb_pretty(jsonb_build_object(
  'trigger_facturacion', exists (
    select 1 from pg_trigger
    where tgrelid='public.catalogos'::regclass
      and tgname='linkes_proteger_facturacion' and tgenabled='O'
  ),
  'facturacion_privada', not exists (
    select 1 from (values ('anon'),('authenticated')) r(rol)
    cross join (values ('stripe_customer_id'),('stripe_subscription_id'),
                       ('stripe_price_id'),('bloqueo_alta_tienda')) c(columna)
    where has_column_privilege(r.rol::name,'public.catalogos',c.columna::text,'SELECT')
  ),
  'politica_estadisticas', (
    select qual from pg_policies where schemaname='public'
      and tablename='estadisticas' and policyname='Permitir leer estadisticas'
  ),
  'indice_actual', to_regclass('public.unique_catalogo_por_usuario') is not null,
  'crear_pagina_con_plantilla', pg_get_functiondef(
    to_regprocedure('public.crear_pagina_con_plantilla(text,text,text)')
  )
)) as verificacion;
