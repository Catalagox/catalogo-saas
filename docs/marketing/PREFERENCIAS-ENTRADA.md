# Preferencias de correo visibles al entrar

La solicitud aparece en las pantallas de entrada del panel y del onboarding de Linkes.bio, sólo para cuentas autenticadas con correo verificado sin una decisión vigente. No aparece en páginas públicas de usuarios, checkout, editores, administración o recuperación de contraseña.

- «Sí, quiero recibirlas» registra el consentimiento explícito a novedades, plantillas y ofertas.
- «No, gracias» registra el rechazo. La solicitud no vuelve a mostrarse para esa dirección, incluso si cambia la versión del texto.
- Cerrar con X pospone la solicitud durante la sesión de navegación, sin modificar preferencias. No impide usar ninguna función.
- El texto de consentimiento, su versión y las preferencias ya existentes de la primera fase se reutilizan. No se importan ni se marcan permisos de usuarios antiguos automáticamente.
- Las preferencias se pueden cambiar en Ajustes > Preferencias de correo o en /dashboard/preferencias-correo.
- No modifica términos de servicio, precios, Stripe, datos de sitios, rutas de autenticación ni DNS. Tampoco activa los envíos de marketing.

## Instalar y probar

Requiere las fases 1 y 2 ya instaladas. No necesita otra migración SQL.
Aplicar el parche y ejecutar:
```bash
node verificar-preferencias-marketing.cjs &&
node verificar-marketing-fase2.cjs &&
npm run build
```

Tras desplegar, probar con una cuenta secundaria propia verificada:
1. Sin elección previa: al entrar al panel o al onboarding debe aparecer la solicitud.
2. Pulsar X: no se cambia ningún permiso y no vuelve a aparecer en esa pestaña/sesión.
3. Abrir una sesión nueva y pulsar «No, gracias»: debe seguir sin permiso y la solicitud debe desaparecer de manera persistente.
4. Desde Preferencias de correo, si se desea, aceptar o retirar el permiso y actualizar el panel de marketing.
5. Comprobar que la página pública de un usuario, el editor, el registro y los flujos de pagos funcionan normalmente.

No se realizaron pruebas con cuentas o correos reales durante la preparación de este parche. Los envíos reales permanecen desactivados hasta decisión y revisión expresa.
