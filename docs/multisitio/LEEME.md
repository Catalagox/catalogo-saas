# Linkes.bio — Evolución profesional, fase 1

Base: `Linkes-Multisitio-Base.zip` recibido el 22/12/2026 (incluye dashboard, estadísticas, QR personalizado y Navidad).

## Incluido
- Centro «Mis sitios» con información real del sitio actual y accesos al editor, enlace, QR y planes.
- Galería de perfiles y tiendas con filtros, vistas previas y aplicación de plantillas compatibles. En tiendas se conserva el diálogo de confirmación del borrador. Las plantillas de otro tipo se pueden explorar, pero no crean ni convierten sitios.
- Editor QR con cinco paletas, colores personalizados, texto de hasta 24 caracteres, vista previa, PNG de 1440 px de ancho y SVG con fondo y margen de lectura. Preferencias locales por ID del sitio.
- El QR de tiendas incluye `?qr=1` para el contador existente; el enlace normal compartido conserva su formato.
- Navegación adaptable, modo claro/oscuro, se conserva Navidad y las estadísticas de los planes existentes.

## Instalación
Desde la raíz de tu repositorio, comprueba primero `git status --short`. No sobrescribas trabajo local que no hayas respaldado. Coloca el ZIP en la raíz y ejecuta:

```bash
unzip -o Linkes-Evolucion-Pro-Fase1.zip -d . &&
npm run build
```

Antes de publicar haz una prueba local con `npm run dev`. Prueba perfiles gratuitos, Perfil Plus, cortesía y tienda activa. Revisa Mis sitios, filtros de plantillas, la confirmación de cambio de plantilla de tienda, las estadísticas y el QR en un móvil. Exporta PNG/SVG y escanéalos desde otro dispositivo.

Los 5 tests de QR se pueden ejecutar con Node 22.6+ (Node 24 usado aquí):

```bash
node --experimental-strip-types --test docs/multisitio/qr-estilo.test.mjs
```

La compilación completa y las pruebas de navegador no se pudieron ejecutar en el entorno de preparación: no había dependencias previamente instaladas y npm no disponía de caché.

Después de verificar:

```bash
git add -- \
'app/(dashboard)/dashboard/Inicio.module.css' \
'app/(dashboard)/dashboard/page.tsx' \
'app/(dashboard)/dashboard/plantillas/page.tsx' \
'app/(dashboard)/dashboard/qr/page.tsx' \
'app/(dashboard)/dashboard/sitios/page.tsx' \
'app/(dashboard)/dashboard/tienda-online/page.tsx' \
'app/(dashboard)/layout.tsx' \
'components/auth/GaleriaAlta.module.css' \
'components/auth/GaleriaAlta.tsx' \
'components/dashboard/GaleriaDashboard.tsx' \
'components/dashboard/QrStudio.tsx' \
'components/dashboard/principal/Sidebar.tsx' \
'components/dashboard/tienda-online/SelectorPlantillas.tsx' \
'lib/secciones.ts' \
'lib/sitios/direccion-publica.ts' \
'lib/sitios/estilo-qr.ts' \
'docs/multisitio' &&
git commit -m "Mejora gestión de sitios, galería y editor QR profesional" &&
git push origin main
```

## Fase 2: simultaneidad real
Esta fase NO cambia la base de datos ni habilita un segundo sitio. El SQL `diagnostico.sql` es una consulta de lectura para ejecutar en Supabase SQL Editor; devuelve metadatos del esquema y conteos agregados. Revisa antes de compartir que las definiciones de políticas no contengan datos sensibles.

Los archivos históricos incluyen funciones que presuponen una sola fila por usuario y usan `ON CONFLICT (user_id)`. El esquema real debe confirmarse antes de preparar una migración. La siguiente fase debe adaptar las operaciones al ID del sitio (incluidas sesiones Stripe, webhooks, editor, pedidos, almacenamiento, estadísticas y RLS), probar en una base de desarrollo y preservar IDs, slugs, suscripciones, pedidos y datos de clientes actuales.
