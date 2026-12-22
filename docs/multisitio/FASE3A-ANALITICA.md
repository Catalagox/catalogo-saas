# Linkes Analytics Pro — fase 3A

Base: commit de usuario 5b4c8c2, migración multisitio confirmada y una cuenta de prueba con el perfil publicado y la tienda en pago pendiente. No modifica Stripe, los planes, los diseños publicados ni las cuentas.

## Orden de instalación

1. Respaldar Supabase. Descomprimir el ZIP en main y ejecutar npm run build. No publicar aún.
2. Probar el SQL completo 06-analitica-por-sitio.sql en una base de ensayo. En producción, aplicar primero el SQL completo: la inserción antigua sigue siendo compatible, pues el trigger resuelve por propietario de la tienda cuando todavía no llega catalogo_id. Si un bloqueo o comprobación falla, detenerse y enviar el error. El SQL no hace UPDATE a filas históricas ni elimina datos.
3. Ejecutar el diagnóstico de verificación de la entrega. Una vez confirmado, Git add de las rutas del ZIP, commit y push a origin main. Esperar a Vercel.
4. Desde una cuenta propia con Perfil Plus o cortesía, abrir Estadísticas y elegir 7, 30 y 90 días. Confirmar comparación, total, exportación CSV y modo claro/oscuro. Abrir el enlace público en otra pestaña, pulsar un enlace y actualizar el informe. No requiere un pago real.
5. En ensayo con una tienda activa/de cortesía, abrir el enlace normal, QR, producto y categoría. Comprobar los eventos exactos y el ranking. Crear pedidos de prueba (incluidos cancelado, pendiente y pagado) y verificar importes por moneda. No cobrar dinero real. Verificar tienda pendiente y perfil gratuito sin informe, y que otra cuenta no puede leer los datos.
6. No quitar los permisos previos de facturación ni volver al índice anterior. No repetir la Fase 2D.

## Alcance y límites

- Perfil: visitas y clics agregados por día, enlaces con actividad, clics por 100 visitas (no CTR de personas), ranking por enlace.
- Tienda: vistas, productos, categorías, llegadas con marca QR, detalle de producto/categoría para nuevos eventos, pedidos según estado actual y total por moneda de pedidos creados en el rango y marcados pagados/no cancelados. No es ingreso liquidado ni cobro de Stripe.
- No reconstruye el detalle que nunca se registró. Eventos históricos sin catalogo_id se consultan solo si coinciden con el propietario y desde la fecha de creación del comercio; una nota los identifica como atribuidos por cuenta. Los demás se conservan en la tabla para administración. Un identificador exacto nunca se reasigna aunque se elimine una tienda. No hay FK destructiva deliberadamente.
- RLS conserva lectura por propietario y añade una condición de plan/cortesía. Se comprueba el acceso en el servidor y en la base. Las escrituras públicas existentes siguen siendo compatibles; el trigger valida el sitio y la entidad, fija la fecha y deriva el nombre. No equivale a una protección antibots. Una visita registrada no implica una persona distinta.
- Intervalos UTC. Hoy es parcial. Consultas paginadas con límite de 30.000 filas por origen y período (si se excede, pedir rango más corto; no mostrar totales recortados). El CSV contiene las métricas diarias, no datos de compradores. Países, dispositivos, referidos, visitantes únicos y QR individual de perfiles requieren instrumentación adicional; no se muestran cifras ficticias.
- 34 pruebas locales unitarias y estructurales verificadas. No se dispone de dependencias Next.js instaladas ni instancia PostgreSQL para ejecutar la compilación y la migración de integración. Validar en ensayo antes de producción.
