# Linkes.bio — Fase 2A: separación de operaciones por sitio

**Base:** Fase 1, ya compilada en el equipo de Carlos. Este paquete es un paso preparatorio, no una migración; conserva el índice único actual en Supabase.

## Cambios
- Las operaciones propias de tienda buscan una tienda del usuario, no cualquier sitio de su cuenta.
- Ajustes y QR guardan sobre el ID del sitio previamente cargado.
- Los productos y categorías se consultan y modifican con el identificador de la tienda. La limpieza de fotografías se realiza después de confirmar la modificación del producto.
- Stripe incluye el ID de tienda en metadatos de las nuevas sesiones y suscripciones. El webhook valida ID, cliente y propietario si está presente; mantiene la compatibilidad con suscripciones anteriores sin esos metadatos. No cambia los importes ni las suscripciones existentes.
- No se elimina ni se modifica ningún registro durante la instalación. No se habilita todavía la creación de un segundo sitio.

## Antes de instalar
1. Termina y guarda la fase 1 siguiendo `docs/multisitio/LEEME.md`; conserva un respaldo y comprueba `git status --short`.
2. Trabaja en una rama de prueba. No conectes un entorno de prueba a Stripe o Supabase de producción para probar escrituras y pagos.
3. Coloca el ZIP en la raíz del repositorio.

```bash
git switch -c refactor/multisitio-aislamiento &&
unzip -o Linkes-Multisitio-Fase2A.zip -d . &&
npm run build
```

Tests locales disponibles con Node 22.6+:

```bash
node --experimental-strip-types --test docs/multisitio/*.test.mjs
```

Estos tests verifican reglas de asociación, presencia de filtros en el código y opciones QR; no sustituyen tests integrados ni demuestran aislamiento de RLS. Se ejecutaron 12 tests correctamente y la revisión de espacios de Git. No se ejecutó el build completo de la fase 2A aquí porque faltaban dependencias.

## Pruebas de integración pendientes
- Tienda existente: productos, categorías, cambio de foto, pedidos, dominios, ajustes, QR, editor y publicación.
- Perfil gratis, Perfil Plus y cortesía: ajustes, QR, editor y estadísticas.
- Stripe, exclusivamente en entorno de pruebas: checkout de tienda con nuevo ID, portal, renovación, cancelación, recepción de eventos antiguos sin el ID nuevo, Profile Plus, duplicación de webhook, y que no se actualice un perfil al pagar una tienda.
- Revisa los errores de compilación y comportamiento antes de aplicar a producción.

## Segundo diagnóstico
Ejecuta en el SQL Editor de Supabase el archivo `docs/multisitio/02-verificar-funciones.sql`. Solo contiene SELECT y no altera la base. Revisa las definiciones devueltas para asegurarte de que no contienen credenciales ni datos sensibles antes de compartir el resultado. El objetivo es preparar funciones de alta, permisos y estadísticas por sitio. El índice único de user_id debe conservarse hasta completar esa siguiente etapa.

## Guardar el trabajo en la rama de prueba
Después de compilar y verificar, revisa los archivos antes de confirmar el commit. No hagas push a main con estos cambios hasta completar las pruebas de integración.

```bash
git add -- \
'app/(dashboard)/dashboard/agregar-producto/page.tsx' \
'app/(dashboard)/dashboard/ajustes/dominios/page.tsx' \
'app/(dashboard)/dashboard/ajustes/page.tsx' \
'app/(dashboard)/dashboard/categorias/page.tsx' \
'app/(dashboard)/dashboard/paginas/page.tsx' \
'app/(dashboard)/dashboard/pedidos/page.tsx' \
'app/(dashboard)/dashboard/qr/page.tsx' \
'app/(dashboard)/dashboard/tienda-online/editor/page.tsx' \
'app/api/checkout/route.ts' \
'app/api/dominios/conectar/route.ts' \
'app/api/dominios/verificar/route.ts' \
'app/api/pedidos/vistos/route.ts' \
'app/api/stripe/portal/route.ts' \
'app/api/tienda-diseno/borrador/route.ts' \
'app/api/tienda-diseno/publicar/route.ts' \
'app/api/upload-product-image/route.ts' \
'app/api/webhooks/stripe/route.ts' \
'components/dashboard/agregar-producto/CreateProductForm.tsx' \
'components/dashboard/productos/ProductosDashboard.tsx' \
'docs/multisitio/02-verificar-funciones.sql' \
'docs/multisitio/FASE2A.md' \
'docs/multisitio/aislamiento-rutas.test.mjs' \
'docs/multisitio/vinculo-tienda.test.mjs' \
'lib/stripe/vinculo-tienda.ts' &&
git diff --cached --stat &&
git commit -m "Prepara aislamiento de operaciones por sitio"
```
