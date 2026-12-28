/* Ejecutar node verificar-preferencias-marketing.cjs */
const assert=require("node:assert/strict");
const fs=require("node:fs");
const ts=require("typescript");
const antiguo=require.extensions[".ts"];
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
try {
 const {faltaDecision,rutaParaPreferencias,hostParaPreferencias}=require("./lib/marketing/preferencia-visible.ts");
 const {VERSION_CONSENTIMIENTO}=require("./lib/marketing/modelo.ts");
 const base={email:"persona@example.test",acepta:true,version_texto:VERSION_CONSENTIMIENTO};
 assert.equal(faltaDecision(null,base.email),true);
 assert.equal(faltaDecision(base," Persona@example.test "),false);
 assert.equal(faltaDecision({...base,acepta:false},base.email),false);
 assert.equal(faltaDecision({...base,acepta:false,version_texto:"anterior"},base.email),false);
 assert.equal(faltaDecision({...base,version_texto:"anterior"},base.email),true);
 assert.equal(faltaDecision(base,"otra@example.test"),true);
 for(const ruta of ["/dashboard","/dashboard/sitios","/dashboard/plantillas","/onboarding","/elegir-plantilla","/panel-web","/dashboard/"])assert.equal(rutaParaPreferencias(ruta),true);
 for(const ruta of ["/","/usuario","/dashboard/editor","/dashboard/administracion","/dashboard/preferencias-correo","/auth","/auth/nueva-password","/suscripcion","/dashboard/pedidos"])assert.equal(rutaParaPreferencias(ruta),false);
 for(const host of ["linkes.bio","localhost","127.0.0.1"])assert.equal(hostParaPreferencias(host),true);
 for(const host of ["usuario.linkes.bio","catalagox.com","linkes.bio.example.test"])assert.equal(hostParaPreferencias(host),false);
 console.log("OK: rutas privadas de entrada, decisiones persistidas, cambio de correo y versión; una negativa no se vuelve a solicitar.");
}finally{if(antiguo)require.extensions[".ts"]=antiguo;else delete require.extensions[".ts"];}

// Prueba de contrato del endpoint con clientes ficticios, sin leer usuarios reales.
async function probarRuta(){
 const fuente=fs.readFileSync("app/api/marketing/preferencias/route.ts","utf8");
 const codigo=ts.transpileModule(fuente,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const id="00000000-0000-4000-8000-000000000001", otro="00000000-0000-4000-8000-000000000002";
 let user={id,email:"persona@example.test",email_confirmed_at:"2026-12-28"}, row=null, llamadas=0, fallo=false;
 const admin={from:()=>({select:()=>({eq:(_k,v)=>{assert.equal(v,id);return {maybeSingle:async()=>({data:row,error:fallo?{}:null})};}})}),rpc:async(nombre,args)=>{assert.equal(nombre,"linkes_marketing_preferencia_v1");assert.equal(args.p_user_id,id);llamadas++;return {data:args.p_acepta,error:null};}};
 const srv={usuarioMarketing:async()=>user,hostMarketing:h=>h==="linkes.bio",mismoOrigen:r=>r.headers.get("host")==="linkes.bio"&&r.headers.get("origin")==="https://linkes.bio",json:(d,status=200)=>Response.json(d,{status,headers:{"Cache-Control":"private, no-store"}})};
 const mod={exports:{}};
 const cargar=nombre=>{
  if(nombre==="@/lib/supabase/admin")return {createAdminClient:()=>admin};
  if(nombre==="@/lib/marketing/servidor")return srv;
  if(nombre==="@/lib/marketing/modelo")return {esUuid:v=>typeof v==="string"&&v.length===36};
  if(nombre==="@/lib/marketing/preferencia-visible")return {faltaDecision:(p,e)=>!p||p.email!==e};
  throw Error("Importación inesperada: "+nombre);
 };
 new Function("require","module","exports",codigo)(cargar,mod,mod.exports);
 const {GET,POST}=mod.exports;
 const req=(body,host="linkes.bio",origin="https://linkes.bio")=>new Request("https://linkes.bio/api/marketing/preferencias",{method:body===undefined?"GET":"POST",headers:{host,origin,"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)})});
 assert.equal((await GET(req(undefined,"otro.linkes.bio"))).status,404);
 user=null;assert.deepEqual(await (await GET(req())).json(),{pendiente:false});
 user={id,email:"persona@example.test",email_confirmed_at:"2026-12-28"};
 assert.deepEqual(await (await GET(req())).json(),{pendiente:true,cuenta:id});
 row={email:user.email,acepta:false};assert.deepEqual(await (await GET(req())).json(),{pendiente:false});
 fallo=true;assert.equal((await GET(req())).status,503);fallo=false;
 assert.equal((await POST(req({acepta:true,cuenta:otro}))).status,409);
 assert.equal((await POST(req({acepta:"true",cuenta:id}))).status,400);
 assert.equal((await POST(req({acepta:true,cuenta:id},"linkes.bio","https://otra.test"))).status,404);
 assert.equal(llamadas,0);
 assert.deepEqual(await (await POST(req({acepta:false,cuenta:id}))).json(),{acepta:false});
 assert.deepEqual(await (await POST(req({acepta:true,cuenta:id}))).json(),{acepta:true});
 assert.equal(llamadas,2);
 user=null;assert.equal((await POST(req({acepta:true,cuenta:id}))).status,401);assert.equal(llamadas,2);
 console.log("OK: endpoint privado, consulta sin sesión, origen, cambio de cuenta y registro explícito de sí/no.");
}
probarRuta().catch(err=>{console.error(err);process.exitCode=1});
