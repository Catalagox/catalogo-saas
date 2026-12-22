# Fase 2B — Protección previa al multisitio
El diagnóstico real confirmó que los roles de acceso de la aplicación tienen permisos de lectura completos sobre catalogos, incluidas columnas Stripe. Además, la política SELECT de estadisticas permite leer cualquier fila a usuarios autenticados. Las funciones de alta y el índice único por usuario todavía impiden crear dos sitios.

## Instalar en main
1. Realiza un respaldo. Usa una base separada y Stripe en modo de prueba para realizar pruebas de escritura y cobro.
2. Extrae Linkes-Multisitio-Fase2B-Seguridad.zip en la raíz y ejecuta npm run build.
3. Ejecuta node --experimental-strip-types --test docs/multisitio/*.test.mjs (requiere Node >=22.6).
4. Verifica checkout nuevo, checkout existente, portal de cliente, abandono del pago inicial y publicaciones públicas. Comprueba también Plus y cortesías. Si un cliente histórico no tiene metadata.supabaseUserId en Stripe, las operaciones de facturación de tienda se rechazarán hasta que un administrador confirme su vinculación real. No asignes metadatos basándote solamente en una dirección de correo o en una fila cuyo origen no hayas verificado. No afecta la renovación de Stripe ni cambia los planes existentes.
5. Después de validar, confirma y sube a main. Espera a que el despliegue de Vercel se haya completado ANTES de aplicar SQL. No apliques el SQL a un despliegue anterior: el checkout anterior necesita leer y escribir stripe_customer_id con el cliente de sesión.
6. Ejecuta el SQL docs/multisitio/03-proteger-facturacion.sql en una base de ensayo primero y luego en Supabase cuando las pruebas hayan pasado. La transacción no elimina ni actualiza registros actuales. Restringe los datos técnicos de Stripe de catalogos, protege los campos de facturación de inserciones/actualizaciones directas y limita la lectura de estadísticas al usuario. No elimina el INSERT público de estadísticas porque las visitas existentes lo utilizan.
7. Repite las pruebas de acceso al sitio público, estadísticas, creación de perfiles y tiendas, publicación, checkout y portal. No introduzcas datos privados en los resultados que compartas.

No se ha probado el SQL contra una instancia PostgreSQL real ni se ha compilado Next.js aquí porque faltan dependencias. Se han ejecutado 15 pruebas locales de código, en parte estructurales; no sustituyen pruebas de integración. Esta fase no elimina el índice unique_catalogo_por_usuario, no habilita el segundo sitio ni completa la revisión de todos los permisos/vistas/RPC públicas.
