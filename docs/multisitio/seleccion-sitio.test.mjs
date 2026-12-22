import {test} from "node:test";
import assert from "node:assert/strict";
import {elegirSitio,tipoDeRuta,tipoSitio} from "../../lib/sitios/seleccion.ts";
import {readFileSync} from "node:fs";
const perfil={id:"perfil",tipo_sitio:"pagina_web",pago_inicial_pendiente:false};
const tienda={id:"tienda",tipo_sitio:"tienda",pago_inicial_pendiente:false};
const pendiente={...tienda,pago_inicial_pendiente:true};
const src=p=>readFileSync(new URL("../../"+p,import.meta.url),"utf8");
test("una cuenta con un único sitio conserva su acceso aunque tenga una preferencia antigua",()=>{
  assert.equal(elegirSitio([perfil],"tienda"),perfil);
  assert.equal(elegirSitio([tienda],"pagina_web"),tienda);
  assert.equal(elegirSitio([],"tienda"),null);
});
test("la preferencia de tipo selecciona exactamente el sitio correspondiente",()=>{
  assert.equal(elegirSitio([tienda,perfil],"pagina_web"),perfil);
  assert.equal(elegirSitio([perfil,tienda],"tienda"),tienda);
  assert.equal(elegirSitio([tienda,perfil],null),perfil);
  assert.equal(tipoSitio("otro"),null);
});
test("una tienda pendiente no bloquea el perfil por defecto",()=>{
  assert.equal(elegirSitio([pendiente,perfil],null),perfil);
  assert.equal(elegirSitio([pendiente,perfil],"tienda"),pendiente);
  assert.equal(elegirSitio([pendiente],null),pendiente);
});
test("las rutas comerciales y de perfil tienen tipo fijo, las herramientas son compartidas",()=>{
  assert.equal(tipoDeRuta("/dashboard/editor"),"pagina_web");
  assert.equal(tipoDeRuta("/dashboard/tienda-online/editor"),"tienda");
  assert.equal(tipoDeRuta("/dashboard/ajustes/dominios"),"tienda");
  assert.equal(tipoDeRuta("/dashboard/qr"),null);
  assert.equal(tipoDeRuta("/dashboard/sitios"),null);
});
test("el alta adicional se protege con RPC y el nuevo sitio se selecciona por ID",()=>{
  const alta=src("app/(public)/onboarding/page.tsx");
  const form=src("components/auth/OnboardingForm.tsx");
  const sitios=src("app/(dashboard)/dashboard/sitios/page.tsx");
  assert.match(alta,/rpc\("linkes_multisitio_activo"\)/);
  assert.match(alta,/nuevoTipo && !multisitio/);
  assert.match(sitios,/permiteCrear = !permiso.error && permiso.data === true/);
  assert.match(form,/data: idNuevo, error: errorAlta/);
  assert.match(form,/\.eq\("id", idNuevo\)\s*\.eq\("tipo_sitio", tipoActual\)/);
});
test("las cuentas con perfil y tienda no convierten la tienda a perfil",()=>{
 const cambio=src("app/api/checkout/elegir-pagina-gratis/route.ts");
 assert.match(cambio,/if \(perfil && sitio\).*status: 409/);
 assert.match(cambio,/rpc\("linkes_multisitio_activo"\)[\s\S]*?permiso.data === true/);
});
