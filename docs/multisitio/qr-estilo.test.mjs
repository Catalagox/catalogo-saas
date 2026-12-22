import assert from "node:assert/strict";
import { test } from "node:test";
import { contrasteQR, normalizarEstiloQR, QR_INICIAL } from "../../lib/sitios/estilo-qr.ts";

test("colores oscuros sobre fondos claros habilitan exportación",()=>{
  for(const [fg,bg] of [
    ["#000000","#ffffff"],["#103a26","#e7f9ee"],["#113a70","#eff6ff"],
    ["#4c1d70","#faf3ff"],["#4a2c21","#fff5e7"]
  ]) assert.ok(contrasteQR(fg,bg)>=4.5);
});
test("QR invertidos, sin contraste o malformados se bloquean",()=>{
  for(const [fg,bg] of [
    ["#ffffff","#000000"],["#ffffff","#ffffff"],["#777777","#888888"],["invalid","#ffffff"]
  ]) assert.ok(contrasteQR(fg,bg)<4.5);
});
test("configuración dañada no invalida el editor",()=>{
  assert.deepEqual(normalizarEstiloQR(null),QR_INICIAL);
  assert.deepEqual(normalizarEstiloQR({color:"red",fondo:null,tarjeta:"true",texto:17}),QR_INICIAL);
});
test("personalización válida se conserva y el texto queda limitado",()=>{
  assert.deepEqual(normalizarEstiloQR({color:"#AABBCC",fondo:"#FFFFFF",tarjeta:true,texto:"a".repeat(50)}),{color:"#aabbcc",fondo:"#ffffff",tarjeta:true,texto:"a".repeat(24)});
});

import {urlCodigoQR} from "../../lib/sitios/direccion-publica.ts";
test("los QR de ambos tipos incluyen el marcador de llegada",()=>{
  assert.equal(urlCodigoQR("https://linkes.bio/pagina",true),"https://linkes.bio/pagina?qr=1");
  assert.equal(new URL(urlCodigoQR("https://tienda.linkes.bio",false)).searchParams.get("qr"),"1");
  assert.equal(urlCodigoQR("https://catalagox.com/tienda",false),"https://catalagox.com/tienda?qr=1");
});
