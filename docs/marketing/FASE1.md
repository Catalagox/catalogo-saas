# Marketing de Linkes.bio — fase 1 (26/12/2026)

## Qué incorpora
- Administración privada en `/dashboard/administracion/marketing`, reutilizando el UUID de administrador `LINKES_ADMIN_USER_ID` y el mismo dominio permitido de la administración.
- Borradores persistentes, editor, vista previa móvil/escritorio, plantilla HTML y texto plano. La campaña inicial reutiliza el logo y dos capturas reales de las plantillas del proyecto.
- Recuentos de usuarios sin sitio y con consentimiento explícito; no se exportan correos al panel.
- Preferencias voluntarias desde Ajustes, alta y Privacidad, también accesibles para cuentas sin sitio. El permiso queda ligado al correo verificado; los usuarios anteriores no se marcan como autorizados.
- Envío exclusivamente individual de prueba, al buzón fijado en Vercel. Como máximo 5 intentos en 24 horas y 1 cada 15 segundos. Se registra aceptación/rechazo/estado incierto, sin reintento automático. Resend responde mediante la API REST; no se añade ninguna dependencia.
- No hay envíos a segmentos, trabajos automáticos, webhooks de campañas, apertura/clic ni programación en esta fase. La baja desde preferencias requiere iniciar sesión; antes de cualquier campaña real se debe implementar baja directa sin sesión y supresión de rebotes/quejas.

## Instalación
1. Guarda cualquier cambio local. Ejecuta `git status --short`; si tienes cambios, no apliques el parche hasta resolverlos.
2. Extrae `Linkes-Marketing-Fase1.zip` en la raíz de tu repositorio. Comprueba el parche y aplícalo:
   ```bash
   git apply --check marketing-fase1.patch &&
   git apply --index marketing-fase1.patch &&
   node verificar-marketing.cjs &&
   npm run build
   ```
3. En Supabase → SQL Editor → New query abre y copia **completo** el contenido de `supabase/migrations/20261226150000_linkes_marketing_fase1.sql`; ejecuta una vez. Solo agrega tablas privadas y funciones de marketing; no borra ni cambia registros previos. No hagas reset ni ejecutes todas las migraciones históricas. Ejecuta luego `docs/marketing/VERIFICAR.sql` para comprobar permisos y resumen agregado.
4. Si ambos pasos pasan, elimina o mueve fuera del repo los archivos de instalación extraídos (solo el parche, el README de entrega y la copia de SQL que se incluyen en el ZIP, no las rutas nuevas del proyecto). Inspecciona `git diff --cached --stat` y publica:
   ```bash
   git commit -m "Agrega módulo privado de marketing y pruebas de correo" &&
   git push origin main
   ```
5. Accede a https://linkes.bio/dashboard/administracion/marketing con la misma cuenta de administrador. Guarda un borrador y comprueba que al recargar aparece el mismo contenido. Para un usuario no administrador debe quedar inaccesible.

## Resend: configurar después de instalar
Usa un subdominio de envío dedicado: `marketing.linkes.bio`. El que ya existe, `auth.linkes.bio`, se reserva para tus correos actuales de autenticación. Zoho sigue recibiendo correo en `contacto@linkes.bio`.

- Resend → Domains → Add Domain → `marketing.linkes.bio`. Copia en Vercel los registros DNS exactos de esa pantalla y pide verificación en Resend. No elimines ni reemplaces los registros actuales de Zoho, auth, SPF de raíz, ALIAS, certificados o DMARC.
- En Resend, crea una API key nueva **solo de envío** restringida a ese dominio si la opción está disponible. Nunca la pegues en un chat ni la pongas en un archivo versionado.
- Vercel → proyecto catalogo-saas → Settings → Environment Variables. Agrega, solo al entorno de producción:
  - `LINKES_MARKETING_RESEND_API_KEY` = clave privada recién creada.
  - `LINKES_MARKETING_TEST_EMAIL` = tu buzón de prueba (por ejemplo `catalagoxx@gmail.com`).
- No cambies `LINKES_ADMIN_USER_ID`, `SUPABASE_SERVICE_ROLE_KEY`, la configuración SMTP de Supabase ni las variables de Stripe. No uses prefijo NEXT_PUBLIC_ para la clave.
- Redeploy para que las variables nuevas estén disponibles.
- Abre Marketing, guarda el borrador, comprueba que el destinatario de prueba es tu propio buzón, confirma la casilla y pulsa Enviar prueba. El remitente será Linkes.bio <novedades@marketing.linkes.bio> y Reply-To contacto@linkes.bio.
- Revisa entrega real y Show original en Gmail: SPF, DKIM y DMARC. Resend aceptada no significa entregada.
- El límite local de 5 intentos no garantiza disponibilidad de cuota Resend, que puede compartirse con los correos transaccionales. Comprueba tu cuota antes de enviar.

## Verificación con cuentas reales
- Administrator: abrir Marketing, crear/editar/guardar borrador, recargar y comprobar. Prueba individual solo cuando Resend verificado.
- Cuenta propia de prueba sin sitio: visitar https://linkes.bio/dashboard/preferencias-correo. Aceptar novedades voluntariamente; comprobar cambio en resumen de Marketing. Retirar; comprobar que el contador baja. No actives permisos para otros usuarios.
- Cuenta ordinaria: acceso a preferencias sí, a administración y a sus API no. No se modifica el registro ni la sesión normal.
- Revisar perfil, tienda activa, login/OTP, recuperación y publicación como comprobación de regresión.

## Próxima fase (no incluida)
El análisis de Supabase encontró 379 usuarios sin sitio y 363 sin actividad reciente, pero no encontró el historial de pagos suficiente ni consentimiento publicitario registrado. El historial de Stripe antiguo y los términos aceptados deben verificarse antes de decidir a quién se puede enviar publicidad; las cuentas con permiso explícito pueden seguir siendo excluidas por historial comercial.
Antes del lanzamiento: diseñar baja directa mediante token opaco, implementar lista de supresión por rebotes/quejas, registro de envíos idempotente, cuotas, auditoría de destinatarios, métricas de entrega, política de retención y revisión de los textos. No usar etiquetas o metadatos de correo verificado para inventar consentimiento. No enviar un correo promocional para pedir permiso a quienes aún no lo han otorgado.
