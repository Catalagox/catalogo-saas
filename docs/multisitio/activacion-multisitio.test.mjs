import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=f=>readFileSync(new URL("../../"+f,import.meta.url),"utf8");
const sql=read("docs/multisitio/05-activar-multisitio.sql");
test("la nueva garantía se crea antes de retirar la anterior y activar el selector",()=>{
  assert.match(sql,/create unique index catalogos_usuario_tipo_unico on public.catalogos\(user_id,tipo_sitio\)/);
  assert.ok(sql.indexOf("create unique index")<sql.indexOf("drop index public.unique_catalogo_por_usuario"));
  assert.ok(sql.indexOf("drop index public.unique_catalogo_por_usuario")<sql.indexOf("function public.linkes_multisitio_activo()"));
  assert.ok(sql.trim().endsWith("commit;"));
});
test("las nuevas altas se identifican por tipo, no por una fila inespecífica",()=>{
  assert.equal([...sql.matchAll(/on conflict\(user_id,tipo_sitio\)/g)].length,2);
  assert.match(sql,/user_id=v_usuario and tipo_sitio=p_tipo/);
  assert.match(sql,/where id=v_catalogo and user_id=v_usuario and tipo_sitio=p_tipo/);
  assert.match(sql,/values\(v_usuario,v_nombre,v_pais,'tienda',null,'incomplete',false,true\)/);
});
test("políticas restrictivas de productos y categorías limitan escritura al sitio comercial",()=>{
  assert.equal([...sql.matchAll(/as restrictive for (insert|update) to authenticated/g)].length,4);
  assert.match(sql,/ca.catalogo_id=productos.catalogo_id/);
});
test("las ofertas no sugieren convertir una tienda cuando multisitio está activo",()=>{
  assert.match(read("app/api/checkout/route.ts"),/puedeElegirPaginaGratis = Boolean\(catalogo\?\.pago_inicial_pendiente\) && !multisitioActivo/);
  assert.match(read("components/marketing/suscripcion/SuscripcionClient.tsx"),/router.push\("\/onboarding\?nuevo=tienda"\)/);
  assert.match(read("app/(marketing)/suscripcion/perfil-plus/page.tsx"),/onboarding\?nuevo=pagina_web/);
});
