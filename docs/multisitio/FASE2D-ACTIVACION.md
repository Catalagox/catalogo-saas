# Fase 2D — Activar un perfil y una tienda por cuenta

Base verificada: commit 457962b (2BC). Este paquete contiene 3 ajustes de navegación/facturación, la migración SQL y pruebas estructurales.

1. Respaldar la base y guardar el trabajo local.
2. En main, descomprimir Linkes-Multisitio-Fase2D.zip y ejecutar npm run build.
3. Opcional: node --experimental-strip-types --test docs/multisitio/*.test.mjs (Node 22.6+).
4. Probar primero en una base de ensayo, con Stripe test mode, el SQL 05-activar-multisitio.sql y verificar: perfil sin tienda, tienda sin perfil, perfil + tienda pendiente, perfil + tienda activa, registro, publicación, QR, ajustes, productos, categorías, pedidos, Plus/cortesía, checkout/portal y enlaces existentes. Intentar una segunda tienda o un segundo perfil debe fallar. Intentar un slug ocupado debe fallar. Los productos no deben poder asociarse al perfil.
5. Una vez verificado, confirmar y subir en main:
   unzip -Z1 Linkes-Multisitio-Fase2D.zip | git add --pathspec-from-file=- &&
   git commit -m "Habilita perfiles y tiendas independientes por cuenta" &&
   git push origin main
6. Esperar despliegue de Vercel y aplicar el mismo SQL completo en Supabase. Si devuelve error, NO ejecutes fragmentos; envía el error. El SQL usa una transacción, un tiempo de espera de bloqueo, preflight del esquema y permisos, y activa el RPC al final. No modifica datos existentes ni elimina tablas o la restricción global de slug.
7. Verifica primero con cuentas tuyas de ensayo. No realices cobros reales para probar.
8. Después de que existan cuentas con dos sitios, NO restaures automáticamente el índice antiguo de un sitio por usuario ni despliegues código anterior al selector, pues sería incompatible con los nuevos datos.

El índice nuevo impone como máximo un perfil y una tienda por cuenta. La creación no concede un plan de pago; los nuevos comercios comienzan con pago pendiente. Los precios, IDs de clientes, vencimientos y cortesías no se modifican. El alta independiente se habilita solo al finalizar la migración. Las estadísticas de perfil ya están asociadas al ID del perfil; el histórico de tienda aún usa user_id, compatible con una sola tienda por cuenta. La revisión íntegra de las demás vistas y funciones públicas queda pendiente.

Validación: 25 tests unitarios/estructurales pasaron en el entorno de preparación. No se disponía de servidor PostgreSQL ni de dependencias Next.js para la compilación o pruebas de integración de esta fase.

## Corrección posterior al diagnóstico de producción

El commit d4bb108 compiló y se publicó, pero la primera ejecución del SQL abortó porque existía completar_onboarding(text,text), RPC del antiguo trial de siete días. El diagnóstico confirma que el índice original sigue presente y el nuevo y el indicador de activación aún no existen. Se comprobó que el formulario del repositorio utiliza crear_sitio_con_dominio y no la RPC antigua.

El 05 actualizado comprueba referencias de otras rutinas y dependencias registradas; retira el cuerpo de la RPC antigua conservando firma y tipo de retorno, revoca su ejecución para los roles de aplicación y conserva el preflight original. Todo ocurre en la misma transacción que el cambio de índice. Si hay dependencias, o cualquier otro error, no forzar el despliegue: enviar el mensaje. La comprobación textual no puede garantizar detectar clientes externos desconocidos o llamadas SQL dinámicas. El alta del formulario actual no cambia. Ejecutar el archivo 05 completo, no ambos SQL ni fragmentos por separado. Tras completarlo, verificar la función de activación, ambos índices y el alta dual en ensayo antes de dar la fase por validada.
