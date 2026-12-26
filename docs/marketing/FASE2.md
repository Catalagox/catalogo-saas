# Marketing Linkes.bio · Fase 2
## Alcance y límites
- Requiere la migración, el editor y las variables de la fase 1 ya instalados.
- No activa publicidad automáticamente, no otorga permisos en masa, no contacta a usuarios sin consentimiento explícito, no lee Stripe por API ni modifica tiendas, facturación, autenticación o los DNS.
- Las cuentas sin sitio actual, verificadas, sin registro local de pagos/suscripciones y con consentimiento son candidatas. La ausencia de datos no prueba que nunca pagaron. Revisar individualmente en Stripe el correo, identidad y cualquier historial antiguo disponible; excluir si existen pagos, dudas o una identificación insuficiente.
- El consentimiento es voluntario. Registrarse o verificar el correo no es aceptar publicidad. No importar todos los correos antiguos a Resend. Si hay evidencia documental previa de consentimiento, analizarla antes de una importación específica; no existe importación automática en esta versión.
- La revisión comercial vence a las 72 horas y se revalida junto con la elegibilidad en cada reserva. Las revisiones caducadas se omiten en la cola; no se añaden automáticamente destinatarios a una campaña preparada.
- Emisor: Linkes.bio <novedades@marketing.linkes.bio>; respuestas: contacto@linkes.bio. No sustituir las claves ni registros DNS de auth o Zoho.

## 1. Instalar
1. Aplicar el parche al commit que contiene la fase 1. Verificar antes de confirmar el commit.
2. Ejecutar la migración de fase 2 completa en SQL Editor (Supabase) y luego `docs/marketing/VERIFICAR-FASE2.sql`. La migración no envía ningún correo ni crea permisos.
3. Desplegar a producción. Mantener `LINKES_MARKETING_LIVE_ENABLED=false` o sin definir.

## 2. Configurar webhook e interruptor
En Resend > Webhooks, crear un webhook HTTPS para:
`https://linkes.bio/api/webhooks/marketing`
Seleccionar email.sent, email.delivered, email.bounced, email.complained, email.failed y email.suppressed (si está disponible).
Guardar el secreto de firma del webhook (whsec_...):
- Vercel > proyecto catalogo-saas > Settings > Environment Variables > Production.
- `LINKES_MARKETING_WEBHOOK_SECRET`: secreto de firma, marcado sensible.
- `LINKES_MARKETING_DAILY_LIMIT`: 10 (opcional; rango entero de 1 a 30; tope interno, no es la cuota de Resend).
- `LINKES_MARKETING_LIVE_ENABLED`: false.
- No cambiar `LINKES_MARKETING_RESEND_API_KEY` ni `LINKES_MARKETING_TEST_EMAIL`.
Redesplegar después de guardar las variables. No pegar secretos en SQL, chat, código o Git. Confirmar que el webhook no recibe errores para los eventos de la prueba. Se ignoran los eventos de auth y otros remitentes.

## 3. Comprobar
En /dashboard/administracion/marketing guardar el borrador y enviar una nueva prueba al buzón autorizado. Verificar el correo, remitente, reply-to, botón, imágenes en móvil y SPF/DKIM/DMARC. Después ir a «Envíos y campañas» y actualizar: debe aparecer «Entrega de prueba (7 días) confirmada». No habilitar el envío si falla. La confirmación se vincula al secreto actual y vence tras 7 días. Si se rota el secreto, volver a probar.
La prueba de la fase 1 no contiene el token real de baja; la baja sin sesión, la firma y la cola se verificaron localmente con destinatarios ficticios. En el primer envío expresamente autorizado, comprobar también la entrega de eventos y las cabeceras List-Unsubscribe / List-Unsubscribe-Post; comprobar la baja con una cuenta propia que acepte voluntariamente y cumpla los filtros. Nunca usar cuentas de clientes como prueba de baja.

## 4. Primera campaña real, sólo si hay destinatarios autorizados
1. En preferencias de correo, cada titular puede expresar su elección. No marcar todos como aceptados. Con 0 permisos, el resultado correcto es 0 destinatarios.
2. Revisar los candidatos en el panel y comprobar Stripe. Si los usuarios acaban de entrar para aceptar, el segmento inactivos >30 días no los incluirá: elegir «Todos los usuarios sin sitio» si es adecuado.
3. Guardar y probar la versión actual del borrador; comprobar contenido y condiciones del plan gratuito. Preparar una campaña (copia inmutable y destinatarios únicos, un lanzamiento por borrador).
4. Sólo después de comprobar webhook, destinatarios, condiciones aplicables y funcionamiento de las bajas, poner `LINKES_MARKETING_LIVE_ENABLED=true` en Vercel, redesplegar y activar manualmente la campaña. Activar no envía nada.
5. Confirmar «Enviar hasta 3» para procesar una tanda (máximo 10 intentos en 24 h por defecto; cuota de Resend compartida con auth). Revisar entregas y posibles incidencias antes de continuar. Se recomienda empezar con muy pocos contactos reales autorizados. El sistema no usa tracking de aperturas ni clics; confirmar que esté desactivado en el dominio de marketing en Resend.
6. Una baja, queja o rebote suprime la dirección para futuros envíos. Ante rebote, queja, fallo o error incierto se pausa la campaña; no se puede reanudar si tiene incidencias. Si una función se interrumpe y queda «procesando», consultar el historial de Resend y cancelar la campaña si no se confirma; nunca crear otra para repetir destinatarios inciertos. La aceptación de Resend no garantiza llegada a bandeja principal. El proveedor puede clasificar la campaña como Promociones.

## 5. Límites conocidos
- No hay cron, envío automático, apertura/clic, sincronización de Stripe, ni importación de permisos.
- El historial conserva datos de entrega, bajas y supresión. Definir política de retención y responder las solicitudes de privacidad antes de escalar.
- Los límites de cuotas, la latencia y la disponibilidad del webhook dependen de Resend y Vercel. La verificación local no demuestra la integración de producción ni certifica cumplimiento legal.
- Se excluye toda cuenta con un registro actual de sitio, pago o suscripción; el sistema no puede inferir un sitio previamente borrado.
- La desactivación del interruptor exige redeploy; pausar/cancelar la campaña desde el panel detiene nuevas reservas, no revierte un correo ya aceptado o en vuelo.
