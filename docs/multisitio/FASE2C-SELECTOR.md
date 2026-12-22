# Linkes.bio — Fase 2C: selector y compatibilidad multisitio

Esta actualización sigue en main. Prepara la aplicación para un perfil y una tienda por usuario sin modificar el esquema actual ni abrir todavía la segunda alta.

- Selector en la barra lateral, tarjetas independientes en Mis sitios.
- Inicio, QR, ajustes y estadísticas seleccionan el sitio entre las filas propias.
- Rutas específicas de perfil y tienda conservan filtros por tipo.
- Galería permite cambiar entre los sitios existentes y, tras la futura migración, iniciar un alta adicional.
- La preferencia de navegación se guarda por navegador; no sustituye autenticación/RLS.
- Un alta pendiente no debe sobrescribir un perfil ya existente.
- La alta adicional solo se habilita si el RPC linkes_multisitio_activo devuelve true. En la base actual aún no existe, por lo que la creación adicional sigue cerrada.
- La tabla de estadísticas históricas de tiendas todavía usa user_id. Como en esta evolución solo habrá una tienda por cuenta y los eventos de perfiles ya usan catalogo_id, se conserva el histórico. La siguiente evolución de analítica deberá asociar explícitamente cada evento a su sitio.

## Prueba antes de publicar
En main:
```bash
unzip -o Linkes-Multisitio-Fase2C-Selector.zip -d . &&
npm run build &&
node --experimental-strip-types --test docs/multisitio/*.test.mjs
```

Prueba perfil gratuito, Plus y cortesía, tienda activa, tienda pendiente y tienda vencida en un entorno de prueba; revisa Mis sitios, navegación móvil y escritorio, plantillas, editor, QR, ajustes, inicio de sesión y retorno desde Stripe. El selector debe conservar la única fila existente, aunque se cambie la cookie. En una cuenta sin segundo sitio todavía no debe aparecer el botón de creación. No se deben hacer pagos reales para probar el código.

Los tests locales del paquete son unitarios y estructurales. No se ejecutó Next build aquí por falta de dependencias ni hubo pruebas integradas con dos filas reales.

Después de validar:
```bash
unzip -Z1 Linkes-Multisitio-Fase2C-Selector.zip | git add --pathspec-from-file=- &&
git commit -m "Prepara selector de perfiles y tiendas en una cuenta" &&
git push origin main
```

## Siguiente fase: migración de alta
No elimines unique_catalogo_por_usuario todavía. Hay que reemplazar las funciones que usan ON CONFLICT (user_id) y las comprobaciones de un sitio por cuenta, crear un índice único (user_id, tipo_sitio) y habilitar el RPC en una transacción validada. Debe conservarse el slug único global. Los cambios se probarán primero en una base de ensayo. El SQL de verificación 04-verificacion-previa.sql es de solo lectura.
