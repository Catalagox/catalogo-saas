import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";
const ruta = (p) => readFileSync(new URL("../../"+p, import.meta.url),"utf8");
const tiendas = [
 "app/(dashboard)/dashboard/agregar-producto/page.tsx",
 "app/(dashboard)/dashboard/categorias/page.tsx",
 "app/(dashboard)/dashboard/pedidos/page.tsx",
 "app/(dashboard)/dashboard/paginas/page.tsx",
 "app/(dashboard)/dashboard/tienda-online/editor/page.tsx",
 "app/(dashboard)/dashboard/ajustes/dominios/page.tsx",
 "app/api/dominios/conectar/route.ts","app/api/dominios/verificar/route.ts",
 "app/api/pedidos/vistos/route.ts","app/api/tienda-diseno/borrador/route.ts",
 "app/api/tienda-diseno/publicar/route.ts","app/api/stripe/portal/route.ts",
 "app/api/checkout/route.ts","app/api/upload-product-image/route.ts",
];
test("las consultas comerciales exigen propietario y tipo tienda",()=>{
 for(const f of tiendas) assert.match(ruta(f), /\.from\("catalogos"\)[\s\S]*?\.eq\("user_id", user\.id\)\s*\.eq\("tipo_sitio", "tienda"\)/, f);
});
test("las mutaciones de ajustes exigen ID del sitio",()=>{
 const text=ruta("app/(dashboard)/dashboard/ajustes/page.tsx");
 const cambios=[...text.matchAll(/\.from\("catalogos"\)\s*\.update\([\s\S]*?\.single\(\)/g)];
 assert.equal(cambios.length,3);
 for(const [cambio] of cambios){assert.match(cambio,/\.eq\("user_id", user\.id\)/);assert.match(cambio,/\.eq\("id", sitioId\)/);}
});
test("el checkout incluye el identificador exacto y el webhook lo consume",()=>{
 assert.match(ruta("app/api/checkout/route.ts"),/tiendaCatalogoId: catalogo\.id/);
 assert.match(ruta("app/api/webhooks/stripe/route.ts"),/subscription\.metadata\?\.tiendaCatalogoId/);
});
