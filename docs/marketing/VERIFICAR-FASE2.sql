-- Consultas de lectura. No cambian permisos, no crean campañas, no envían.
select public.linkes_marketing_resumen_v1() as resumen_fase1;
select count(*) as candidatos_con_permiso_y_filtros,
       count(*) filter(where revision='sin_pago_encontrado' and revisado_el>now()-interval '72 hours') as con_revision_vigente
from public.linkes_marketing_candidatos_v2('sin_sitio');
select count(*) as campanas from public.linkes_marketing_campanas;
select count(*) as intentos from public.linkes_marketing_envios where intento_el is not null;
select verificado_el from public.linkes_marketing_estado_webhook;
select tablename,rowsecurity from pg_tables where schemaname='public' and tablename in
 ('linkes_marketing_revision','linkes_marketing_supresiones','linkes_marketing_campanas',
  'linkes_marketing_envios','linkes_marketing_eventos','linkes_marketing_estado_webhook');
