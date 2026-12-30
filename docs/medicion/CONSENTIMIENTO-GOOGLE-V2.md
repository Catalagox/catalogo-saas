# Consent Mode V2 — Linkes.bio

## Qué cambia
- Google Analytics 4 y Google Ads conservan su integración existente. No instalar una segunda etiqueta ni copiar snippets de conversión de Ads. Las conversiones existentes se importan desde GA4.
- Modo básico: los cuatro permisos de consentimiento empiezan denegados. No se carga gtag.js ni se envían eventos antes de la aceptación explícita. Al aceptar, `analytics_storage`, `ad_storage` y `ad_user_data` se conceden; `ad_personalization` queda denegado. Las señales de Google y de personalización se mantienen desactivadas en la configuración.
- La etiqueta existente está vinculada a ambos destinos. Por ello la interfaz solicita un permiso conjunto e informado para medición de visitas y campañas, no dos interruptores simuladamente independientes. Si en el futuro se desea separar ambos consentimientos, primero habrá que revisar el enrutamiento de los destinos de la etiqueta.
- Aceptar/rechazar tienen el mismo peso visual. Personalizar muestra las cookies necesarias y el único permiso opcional. La decisión se conserva en una cookie propia, segura y del host exacto durante 180 días. Si la persona había rechazado el aviso anterior se respeta su rechazo; las antiguas aceptaciones de Analytics no se trasladan a Ads.
- Cambiar la elección desde Privacidad y cookies, el pie de página o Ajustes. Retirar el permiso actualiza Google a "denied", limpia cookies de medición accesibles, cancela compras pendientes de medición y recarga la página si ya se había cargado la etiqueta. También se comprueban cambios de decisión entre pestañas.
- Se conservan registros, publicaciones, compras y exclusión del administrador. El consentimiento no cambia el acceso, el pago, las preferencias de correo ni las estadísticas propias de los sitios. No se cambia la base de datos.
- Solo se preservan los parámetros de atribución permitidos y validados (gclid, gbraid, wbraid, utm_source, utm_medium, utm_campaign). No se guardan identificadores de clic antes de la aceptación; si el visitante abandona la página de destino antes de aceptar, se puede perder esa atribución. No incluir datos personales en parámetros UTM.
- Las marcas temporales de OAuth y checkout quedan vinculadas al permiso vigente; el servidor no consulta pagos ni crea marcas de analítica si no hay consentimiento. No se modifica el inicio de sesión ni la facturación.

## Comprobar tras publicar en Vercel
1. Abre una ventana nueva de incógnito en https://linkes.bio/, sin extensiones bloqueadoras. Usa el dominio raíz, no un subdominio de un cliente, ni una cuenta de administrador. Debe verse el aviso nuevo. Los permisos de correo siguen siendo independientes.
2. En Tag Assistant, antes de aceptar o después de rechazar, puede salir "No Google tags found" o no conectar: es normal en modo básico. Verifica en la pestaña Network del navegador que no se solicita gtag.js, ni se envían hits de Analytics/Ads. No confundir con otras solicitudes necesarias del sitio.
3. Abre https://linkes.bio/privacidad#cookies, pulsa Preferencias de cookies y Aceptar. Si Tag Assistant estaba desconectado, vuelve a conectar con la ventana de prueba abierta. En Consent, verifica default = denied y update = granted para analytics_storage/ad_storage/ad_user_data, y ad_personalization = denied. En Hits Sent, comprueba page_view al destino G-181DBYJ8QZ. La etiqueta también puede comunicarse con el destino de Ads ya vinculado.
4. Repite con rechazo desde Preferencias de cookies. Tras recargar, no debe volver a solicitarse gtag.js. Comprueba persistencia tras cerrar y abrir el navegador. No debes ver otro aviso de consentimiento hasta que expire o se borre la cookie.
5. En otra sesión nueva, acepta y crea una cuenta de prueba (no administrador). Comprueba sign_up solo cuando termina el registro, en Analytics > DebugView o Realtime; una cuenta de prueba distinta para el alta por Google. Publica su primer perfil: primer_perfil_publicado debe aparecer una sola vez; una publicación posterior solo debe emitir perfil_publicado. No hagas compras reales para probar.
6. En Google Analytics > Administrar > Flujos de datos > Linkes.bio > Medición mejorada, revisa "Page views" y desactiva la opción de cambios de página basados en el historial del navegador si está activada: el código envía sus propios page_view. Revisa también qué eventos automáticos necesitas y desactiva los que puedan medir rutas o parámetros que no deseas. En Redact data, conserva la redacción de correos y configura las claves de parámetros sensibles (code, token, access_token, refresh_token, email, error_description, etc.). No redactar parámetros de atribución necesarios. La etiqueta puede recopilar información automáticamente según su configuración remota; Tag Assistant permite revisar las solicitudes efectivas.
7. En Google Ads > Goals > All conversions, ya están importadas sign_up (Primary, One) y primer_perfil_publicado (Secondary, One). No crearlas dos veces. manual_event_SIGNUP queda Secondary. Usa un período reciente al revisar y conserva Auto-tagging = Yes. La atribución a anuncios solo se confirma con tráfico de anuncios elegible posterior a la importación y al consentimiento; preparar una cuenta de prueba no crea una conversión atribuida a anuncios. No activar campañas hasta comprobar las nuevas señales.

Documentación de Google: https://developers.google.com/tag-platform/security/guides/consent y https://developers.google.com/tag-platform/security/concepts/consent-mode

## Validación local
```bash
node verificar-analytics.cjs
node verificar-etapa2.cjs
node verificar-etapa3.cjs
node verificar-preferencias-marketing.cjs
node verificar-marketing-fase2.cjs
npm run build
```

Las pruebas locales simulan la cola de Google y respuestas de OAuth y checkout; no envían eventos reales ni hacen pagos. El build se verificó con valores ficticios de entorno (la copia no contiene .env.local). Queda pendiente la verificación visual en un navegador real y la prueba de extremo a extremo en producción con Tag Assistant y GA4. No es una certificación legal de privacidad.
