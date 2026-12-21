const ts=require("typescript"), fs=require("node:fs"), assert=require("node:assert/strict");
function cargar(path,mods={}) {
 const js=ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:false}}).outputText;
 const out={};new Function("exports","require",js)(out,n=>mods[n]);return out;
}
const m=cargar("lib/metricas-panel.ts");
assert.equal(m.hoyAR(new Date("2026-01-01T02:59:00Z")),"2025-12-31");
assert(!m.rangoValido("2025-02-29","2025-03-01","2025-03-02"));
const dias=["2025-03-01","2025-03-02","2025-03-03"].map(dia=>({dia,altas:1,confirmadas:1,sitios:0,publicados:0}));
assert.deepEqual(m.agrupar(dias,"semana").map(d=>d.altas),[2,1]);
assert.equal(m.agrupar(dias,"mes")[0].altas,3);
let id="otro";
process.env.LINKES_ADMIN_USER_ID="test";
process.env.STRIPE_SECRET_KEY="sk_live_simulada";
const pago={customer:"uno",livemode:true,paid:true,captured:true,status:"succeeded",currency:"usd",amount_captured:500,amount_refunded:100};
class Fake {charges={list:()=>[pago,{...pago,customer:"otro"},{...pago,paid:false},{...pago,livemode:false},{...pago,currency:"eur"}]}}
const api=cargar("app/api/administracion/analisis/route.ts",{
 stripe:{default:Fake},"@/lib/metricas-panel":m,
 "@/lib/supabase/server":{createClient:()=>({auth:{getUser:()=>({data:{user:{id}}})}})},
 "@/lib/supabase/admin":{createAdminClient:()=>({rpc:()=>({data:["uno"]})})}
});
const probar=(desde="2025-01-01")=>api.POST(new Request("https://linkes.bio/api/administracion/analisis",{method:"POST",headers:{host:"linkes.bio",origin:"https://linkes.bio"},body:JSON.stringify({desde,hasta:"2025-01-31",tipo:"cobros"})}));
(async()=>{
 assert.equal((await probar()).status,404);id="test";
 assert.equal((await probar("invalida")).status,400);
 assert.deepEqual(await (await probar()).json(),{cantidad:1,bruto:500,reintegrado:100,disputados:0});
 console.log("OK Etapa 3. Fechas, permisos y cobros simulados sin conexiones externas.");
})().catch(e=>{console.error(e);process.exitCode=1});
