# Linkes en localhost y dirección web durante el registro

1. Extrae el ZIP en la raíz de catalogo-saas-limpio sobre la versión que ya tiene Linkes.
2. Reinicia `npm run dev` y abre http://linkes.localhost:3000. Si Next eligió otro puerto, usa el que muestra la consola. Para Catalagox usa http://localhost:3000.
3. Para probar el alta, aplica `supabase/migrations/20261210000100_direccion_durante_alta.sql` en la base de datos que usa tu entorno local. Esta migración requiere la anterior que agrega `formato_enlace_publico`. Si el entorno local y producción usan la misma base, ejecuta el SQL una vez.
4. Para desplegar, aplica el SQL en Supabase de producción antes de subir el código a Vercel. La migración reutiliza un índice único de slug si existe. Si la base tiene duplicados y falta un índice compatible, la migración se revierte y hay que revisar los duplicados.
5. Prueba con una cuenta nueva. Después de elegir la plantilla, escribe el nombre de usuario y elige la dirección. El perfil ofrece Linkes y la tienda ofrece Catalagox. La URL se completa a partir del nombre. La tienda sigue al pago y el perfil sigue al editor.

Los enlaces de la portada local apuntan al registro de producción. Para probar el registro local abre http://localhost:3000/auth?modo=registro. En producción, cada formato de subdominio requiere que su comodín DNS esté activo en Vercel.
