import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {propietarioStripeValido} from "../../lib/stripe/vinculo-tienda.ts";
const read = p => readFileSync(new URL("../../"+p, import.meta.url), "utf8");
test("solo autoriza el propietario Stripe verificado", () => {
  assert.equal(propietarioStripeValido({metadata:{supabaseUserId:"usuario-a"}},"usuario-a"),true);
  assert.equal(propietarioStripeValido({metadata:{supabaseUserId:"usuario-a"}},"usuario-b"),false);
  assert.equal(propietarioStripeValido({metadata:{}},"usuario-a"),false);
  assert.equal(propietarioStripeValido({deleted:true,metadata:{supabaseUserId:"usuario-a"}},"usuario-a"),false);
  assert.equal(propietarioStripeValido({metadata:{supabaseUserId:""}},""),false);
});
test("las rutas de facturacion verifican propietario antes de operar", () => {
  const checkout=read("app/api/checkout/route.ts");
  const portal=read("app/api/stripe/portal/route.ts");
  const alta=read("app/api/checkout/elegir-pagina-gratis/route.ts");
  assert.match(checkout,/createAdminClient\(\)\s*\.from\("catalogos"\)/);
  assert.match(portal,/createAdminClient\(\)\s*\.from\("catalogos"\)/);
  assert.match(checkout,/clienteStripePertenece\(stripe, customerId, user.id\)[\s\S]*?stripe.checkout.sessions.list/);
  assert.match(portal,/clienteStripePertenece\(stripe, catalogo.stripe_customer_id, user.id\)[\s\S]*?stripe.billingPortal.sessions.create/);
  assert.match(alta,/clienteStripePertenece\(stripe, customer, user.id\)[\s\S]*?stripe.checkout.sessions.expire/);
});
test("SQL protege nuevas altas, cambios y lectura de estadísticas", () => {
  const sql=read("docs/multisitio/03-proteger-facturacion.sql");
  assert.match(sql,/revoke select on public.catalogos from public, anon, authenticated/);
  assert.match(sql,/before insert or update on public.catalogos/);
  assert.match(sql,/new.stripe_customer_id := null/);
  assert.match(sql,/new.stripe_customer_id is distinct from old.stripe_customer_id/);
  assert.match(sql,/using \(user_id = \(select auth.uid\(\)\)\)/);
});
