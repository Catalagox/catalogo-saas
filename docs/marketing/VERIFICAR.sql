-- Solo lectura. Resultado agregado; no incluye emails.
select public.linkes_marketing_resumen_v1() as resumen;
select r.rol, t.tabla, has_table_privilege(r.rol, 'public.'||t.tabla, 'SELECT') as puede_leer
from (values ('anon'),('authenticated')) r(rol)
cross join (values ('linkes_marketing_preferencias'),('linkes_marketing_consentimientos'),
 ('linkes_marketing_borradores'),('linkes_marketing_pruebas')) t(tabla);
-- Todos los valores puede_leer deben ser false.
select r.rol, f.funcion, has_function_privilege(r.rol, 'public.'||f.funcion, 'EXECUTE') as puede_ejecutar
from (values ('anon'),('authenticated')) r(rol)
cross join (values ('linkes_marketing_resumen_v1()'),('linkes_marketing_preferencia_v1(uuid,boolean)'),
 ('linkes_marketing_reservar_prueba_v1(uuid)')) f(funcion);
-- Todos los valores puede_ejecutar deben ser false.
