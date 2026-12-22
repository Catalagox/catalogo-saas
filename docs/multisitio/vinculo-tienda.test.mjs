import {test} from "node:test";
import assert from "node:assert/strict";
import {coincideVinculoTienda,idTiendaValido} from "../../lib/stripe/vinculo-tienda.ts";

const tiendaId="00000000-0000-4000-8000-000000000001";
const tienda={id:tiendaId,user_id:"usuario-prueba",stripe_customer_id:"cus_prueba"};
test("el vínculo exacto es válido",()=>assert.ok(coincideVinculoTienda(tienda,tiendaId,"cus_prueba","usuario-prueba")));
test("otro sitio o cliente Stripe no coincide",()=>{
 assert.equal(coincideVinculoTienda(tienda,"otro-id","cus_prueba","usuario-prueba"),false);
 assert.equal(coincideVinculoTienda(tienda,tiendaId,"cus_otro","usuario-prueba"),false);
 assert.equal(coincideVinculoTienda(tienda,tiendaId,"cus_prueba","otro-usuario"),false);
});
test("sin cliente Stripe registrado no permite vincular nuevo checkout",()=>{
 assert.equal(coincideVinculoTienda({...tienda,stripe_customer_id:null},tiendaId,"cus_prueba","usuario-prueba"),false);
});
test("el ID de tienda debe ser UUID",()=>{
 assert.equal(idTiendaValido(tiendaId),true);
 assert.equal(idTiendaValido("perfil"),false);
});
