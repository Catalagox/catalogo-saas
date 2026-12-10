# Elegir dominio durante el registro

Extrae el ZIP sobre el proyecto que ya tiene los cambios de Linkes y del registro. En el SQL Editor de Supabase ejecuta el contenido de `supabase/migrations/20261210000200_elegir_dominio_enlace.sql`. Requiere la migración anterior `20261210000100_direccion_durante_alta.sql`.

Con una cuenta nueva, elige cualquier plantilla. Escribe tu nombre de usuario y elige una de las cuatro direcciones. Crea el sitio y revisa el enlace del editor y el QR del panel. Si eliges una tienda, completa el flujo de activación y prueba también una página de producto.

Los dos dominios ofrecen enlace con ruta y con subdominio. Cada opción con subdominio requiere su comodín activo en Vercel. Aplica la migración antes de desplegar el código.
