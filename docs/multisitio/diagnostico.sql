-- Auditar multisitio en Supabase, SIN modificar datos ni estructura.
-- Ejecutar en SQL Editor y compartir el resultado de la columna diagnostico.
-- No consulta filas de clientes, pedidos ni credenciales; revisa las definiciones de políticas antes de compartir.
with tablas as (
  select c.oid,c.relname,c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind in ('r','p')
    and (c.relname in ('catalogos','categorias','productos','pedidos','estadisticas',
      'perfil_plus','perfil_plus_cortesias','perfil_plus_eventos','accesos_gratis',
      'sitio_borradores','sitio_publicaciones','tienda_diseno','tienda_diseno_borrador','dominios')
      or exists (select 1 from pg_constraint k where k.conrelid=c.oid and k.contype='f'
        and k.confrelid=to_regclass('public.catalogos')))
), columnas as (
  select table_name,column_name,data_type,is_nullable
  from information_schema.columns
  where table_schema='public' and table_name in (select relname from tablas)
), restricciones as (
  select t.relname as tabla,k.conname as nombre,k.contype as tipo,pg_get_constraintdef(k.oid) as definicion
  from pg_constraint k join tablas t on t.oid=k.conrelid
  where k.contype in ('p','u','f','c')
), indices as (
  select tablename as tabla,indexname as nombre,indexdef as definicion
  from pg_indexes
  where schemaname='public' and tablename in (select relname from tablas)
), politicas as (
  select tablename as tabla,policyname as nombre,cmd,roles,qual,with_check
  from pg_policies where schemaname='public' and tablename in (select relname from tablas)
), disparadores as (
  select t.relname as tabla,g.tgname as nombre,p.proname as funcion,
    g.tgenabled as habilitado
  from pg_trigger g join tablas t on t.oid=g.tgrelid
    join pg_proc p on p.oid=g.tgfoid where not g.tgisinternal
), funciones as (
  select p.proname as nombre,pg_get_function_identity_arguments(p.oid) as argumentos,
    p.prosecdef as security_definer
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and (
    p.proname like '%catalogo%' or p.proname like '%tienda%'
    or p.proname like '%perfil%' or p.proname like '%sitio%'
  )
), totales as (
  select tipo_sitio,count(*) as total from public.catalogos group by tipo_sitio
), multiples as (
  select count(*) as cuentas_con_varios_sitios
  from (select user_id from public.catalogos group by user_id having count(*)>1) s
)
select jsonb_pretty(jsonb_build_object(
  'tablas',(select coalesce(jsonb_agg(to_jsonb(t)-'oid'),'[]'::jsonb) from tablas t),
  'columnas',(select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) from columnas c),
  'restricciones',(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from restricciones r),
  'indices',(select coalesce(jsonb_agg(to_jsonb(i)),'[]'::jsonb) from indices i),
  'politicas',(select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) from politicas p),
  'triggers',(select coalesce(jsonb_agg(to_jsonb(d)),'[]'::jsonb) from disparadores d),
  'funciones',(select coalesce(jsonb_agg(to_jsonb(f)),'[]'::jsonb) from funciones f),
  'totales',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from totales t),
  'cuentas_con_varios_sitios',(select cuentas_con_varios_sitios from multiples)
)) as diagnostico;
