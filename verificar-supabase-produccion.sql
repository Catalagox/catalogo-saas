-- Diagnóstico de solo lectura. Ejecutar en el SQL Editor del proyecto objetivo.
select tabla, to_regclass('public.' || tabla) is not null as existe
from (values ('catalogos'), ('sitio_borradores'), ('sitio_publicaciones'),
             ('plantillas_pagina'), ('perfil_plus'), ('tienda_diseno'),
             ('tienda_diseno_borrador')) as requeridas(tabla);

select firma, to_regprocedure('public.' || firma) is not null as existe
from (values ('crear_pagina_en_catalogos(text,text)'),
             ('crear_pagina_con_plantilla(text,text,text)'),
             ('crear_tienda_con_plantilla(text,text,text,jsonb,integer)'),
             ('publicar_bienvenida(uuid)'),
             ('obtener_bloques_publicados(text)'),
             ('perfil_plus_publico(text)')) as requeridas(firma);

select table_name, column_name
from information_schema.columns
where table_schema = 'public' and (
  (table_name = 'catalogos' and column_name in ('tipo_sitio', 'pago_inicial_pendiente'))
  or (table_name in ('sitio_borradores', 'sitio_publicaciones') and column_name = 'bloques')
)
order by table_name, column_name;

select c.relname as tabla, c.relrowsecurity as rls_activo
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
and c.relname in ('catalogos', 'sitio_borradores', 'sitio_publicaciones', 'perfil_plus', 'plantillas_pagina');

select tablename, policyname, roles, cmd, qual, with_check
from pg_catalog.pg_policies
where schemaname = 'public' and tablename in ('catalogos', 'sitio_borradores', 'sitio_publicaciones', 'perfil_plus')
order by tablename, policyname;
