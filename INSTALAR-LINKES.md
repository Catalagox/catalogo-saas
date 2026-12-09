# Activar Linkes en Catalagox

1. Descomprime este ZIP sobre la raíz del proyecto del que salió el respaldo, conservando las carpetas.
2. En el SQL Editor de Supabase de tu proyecto ejecuta el contenido de `supabase/migrations/20261209000100_formato_enlace_publico.sql`. Si aplicas migraciones con la CLI, puedes aplicar esta migración por tu flujo habitual.
3. Sube los cambios a la rama de producción de Vercel. Conserva los dominios raíz conectados al proyecto `catalogo-saas`.
4. En Domains del proyecto agrega `*.linkes.bio` y `*.catalagox.com` como dominios de Production. Verifica que Vercel confirme la configuración y los certificados para ambos. Para los comodines, Vercel necesita gestionar los nameservers.
5. Abre https://linkes.bio, pulsa Crear mi perfil gratis y comprueba que el formulario abre en Catalagox. Con una cuenta nueva, espera ver primero las páginas y perfiles gratis. Con una cuenta que ya tiene un sitio, espera entrar a su panel o continuar el pago pendiente de una tienda.
6. En el editor puedes abrir Configurar enlace. También está en Tu enlace del panel. Guarda el formato, publica y prueba el enlace que muestra el panel con una ventana privada. Repite con una tienda y comprueba un enlace de producto en el subdominio.

Los perfiles se comparten en Linkes y las tiendas en Catalagox. El formato elegido se usa para compartir y generar el QR. Ambas variantes de cada dirección funcionan cuando están activos los comodines. Los enlaces históricos de perfiles en catalagox.com/su-nombre siguen disponibles mientras conserves el mismo identificador.
