# Linkes Analytics Pro 3B — Audiencia

Base: commit del usuario 7783f0b, Fase 3A compilada y publicada. La captura del perfil de prueba confirma datos reales y acceso por cortesía. No cambia cuentas, Stripe, sitio activo, ni publicaciones. No requiere paquetes NPM adicionales.

## Instalación
1. Descomprimir en main y ejecutar npm run build. No hacer push aún.
2. Respaldar Supabase y probar 07-audiencia-analitica.sql primero en una base de ensayo. Aplicar la migración completa antes del despliegue del código. No volver a ejecutar 05 ni 06. Si falla, enviar el error exacto; no ejecutar fragmentos.
3. Verificar las funciones/tablas creadas. Solo después confirmar y subir las rutas del ZIP a main; esperar a Vercel.

## Prueba funcional
- Abrir una página publicada con plan/cortesía. Al pie hay una elección opcional de estadísticas para ese sitio. No se mide audiencia hasta aceptar. Rechazar no bloquea ninguna función; las métricas básicas anteriores siguen existiendo.
- Aceptar, abrir Estadísticas y comprobar que aparece la muestra; recargar el sitio varias veces en menos de 30 segundos y confirmar que la muestra no aumenta en cada recarga. Tras 30 segundos y una nueva carga se puede contabilizar otra muestra; el navegador estimado del día sigue siendo uno.
- El QR nuevo de perfil y tienda contiene ?qr=1. Probar el QR recién generado, con consentimiento. Los QR de perfil impresos previamente no tienen ese marcador y siguen abriendo la página pero no se atribuyen como QR.
- Revocar desde «Preferencias de estadísticas» al pie; confirmar que ya no se envían muestras y se elimina el token local. Probar rechazo, DNT/GPC, un perfil gratuito, otro propietario y una tienda pendiente. Un navegador diferente, otro día o si se borra el almacenamiento puede incrementar la estimación. No usar transacciones reales.
- Los países dependen de la cabecera geográfica de Vercel; cuando no está disponible aparece Sin determinar. El navegador/dispositivo y la procedencia son aproximados: políticas de referrer y aplicaciones móviles pueden ocultar el origen. No se almacena IP, URL de referencia ni agente de usuario completo en estas nuevas tablas.
- Probar las estadísticas antiguas de una tienda pagada/cortesía (7,30,90 días) y comparar los totales antes/después. Se agrupan en PostgreSQL con la misma regla histórica del 06, evitando transferir filas individuales al servidor. Si hay más de 30.000 grupos, se pide reducir el rango. Pedidos conservan la consulta anterior.

## Muestras y privacidad
La sección de audiencia tiene su propio universo. Las llegadas QR de perfil son muestras opcionales nuevas, no conteos reconstruidos. En tienda los conteos QR básicos siguen independientes. No incluye visitantes gratuitos sin acceso de analítica ni páginas secundarias; la instrumentación nueva se ejecuta solo en la portada publicada. Las muestras opcionales no corresponden a todas las visitas ni personas únicas: los navegadores se deduplican dentro de cada día UTC y se suman entre días. Se aplica un mínimo de 30 segundos, máximo 50 muestras por navegador-día y 10.000 por sitio-día; software automatizado puede rotar tokens, los límites no garantizan eliminar todo tráfico artificial.

Se almacena una elección por sitio y un UUID aleatorio diferente por día en almacenamiento local tras aceptar. El token anterior no se reutiliza al cambiar de día; se sustituye al regresar o se elimina al retirar el permiso. La base conserva solo hash diario por sitio; las huellas y cupos anteriores se purgan al registrar nuevas muestras (también por lotes para sitios sin tráfico). Los agregados permanecen y se eliminan al eliminar el sitio. Si se desea mantenimiento en días sin tráfico alguno:
```sql
DELETE FROM public.linkes_audiencia_control WHERE dia < (now() at time zone 'UTC')::date;
DELETE FROM public.linkes_audiencia_cupo WHERE dia < (now() at time zone 'UTC')::date;
```
No ejecutar sobre las tablas de agregados. La política de privacidad se actualizó y el administrador debe comprobar que las condiciones y el consentimiento son adecuados para los países en que opera. El tratamiento de solicitudes por los proveedores de infraestructura es independiente.

## Validación local
41 pruebas unitarias y estructurales, comprobación de sintaxis TS no JSX. No se dispone de dependencias Next.js ni de PostgreSQL local para compilación y pruebas integradas; es obligatorio validar antes del push. No se verificó la apariencia renderizada de la nueva sección.
