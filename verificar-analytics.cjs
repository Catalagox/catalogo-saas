/* Simulaciones locales: no se contactan Google, Supabase ni Stripe. */
const assert = require("node:assert/strict"), fs = require("node:fs"), ts = require("typescript"), vm = require("node:vm");
const { randomUUID } = require("node:crypto");
const { NextResponse, NextRequest } = require("next/server");
function cargar(path, vars={}, imports={}) {
  const source=ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  const exports={};
  vm.runInNewContext(source,{exports,require:n=>{if(!(n in imports))throw Error("Importación inesperada: "+n);return imports[n]},...vars});
  return exports;
}
const consentimiento=cargar("lib/medicion/consentimiento.ts",{URL,URLSearchParams});
const alta=cargar("lib/alta-google.ts");
const ga=cargar("lib/compra-ga.ts");
function almacenamiento() {
  const datos=new Map();
  return {datos,getItem:k=>datos.get(k)??null,setItem:(k,v)=>datos.set(k,String(v)),removeItem:k=>datos.delete(k)};
}
function navegador({cookies={},anterior=null,host="linkes.bio",path="/onboarding",fetch=async()=>new Response(null,{status:204})}={}) {
  const jar=new Map(Object.entries(cookies)), localStorage=almacenamiento(), sessionStorage=almacenamiento(), scripts=[], handlers={};
  if(anterior!==null)localStorage.setItem(consentimiento.claveAnterior,anterior);
  let bloquear=false,recargas=0,llamadas=0;
  const location={hostname:host,pathname:path,search:"",reload:()=>recargas++};
  const window={addEventListener:(k,f)=>handlers[k]=f,removeEventListener:()=>{}};
  const document={
    get cookie(){return Array.from(jar.entries(),([k,v])=>k+"="+v).join("; ")},
    set cookie(v){if(bloquear)return;const [kv,...attrs]=v.split(";");const i=kv.indexOf("=");const k=kv.slice(0,i);if(attrs.some(a=>a.trim()==="Max-Age=0"))jar.delete(k);else jar.set(k,kv.slice(i+1))},
    referrer:"https://example.test/privado?email=persona@example.test",
    addEventListener:()=>{},removeEventListener:()=>{},createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}
  };
  const variables={window,document,location,localStorage,sessionStorage,crypto:{randomUUID},process:{env:{}},URL,URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:async(...a)=>{llamadas++;return fetch(...a)}};
  const nav=cargar("lib/medicion/navegador.ts",variables,{"./consentimiento":consentimiento,"../alta-google":alta});
  const m=cargar("components/analitica/Medicion.tsx",variables,{"react":{useState:v=>[v,()=>{}],useEffect:f=>f()}, "lucide-react":{}, "react/jsx-runtime":{}, "next/navigation":{usePathname:()=>location.pathname},"@/lib/alta-google":alta,"@/lib/compra-ga":ga,"@/lib/medicion/consentimiento":consentimiento,"@/lib/medicion/navegador":nav});
  return {m,nav,window,document,location,localStorage,sessionStorage,jar,scripts,handlers,setBloqueo:v=>bloquear=v,get recargas(){return recargas},get llamadas(){return llamadas},get cola(){return (window.dataLayer||[]).map(a=>Array.from(a))},get eventos(){return this.cola.filter(x=>x[0]==="event")},render:()=>m.default()};
}
async function test() {
  const {cookieConsentimiento:c,cookieSinGA:x}=consentimiento;
  const t=Date.now();
  for(const [inicio,delta,provider,ok] of [[t-5000,-2000,"google",true],[t-5000,-10000,"google",false],[t-650000,-1000,"google",false],[undefined,-2000,"google",false],[t-5000,-1000,"email",false],[t-5000,5000,"google",false]]) {
    assert.equal(alta.esAltaGoogle(inicio?.toString(),{created_at:new Date(t+delta).toISOString(),app_metadata:{provider}},t),ok);
  }
  const v="si."+"a".repeat(32), otro="si."+"b".repeat(32);
  assert.equal(consentimiento.permisoMedicion(c+"="+v),v);
  for(const cookies of ["",c+"=si",c+"=no",c+"="+v+"; "+c+"="+otro,c+"="+v+"; "+x+"=1"])assert.equal(consentimiento.permisoMedicion(cookies),null);
  assert.equal(consentimiento.urlMedicion("/auth","?code=secreto&gclid=abc_123&utm_source=google&email=test%40x.com&utm_campaign=hola%20mundo"),"https://linkes.bio/auth?gclid=abc_123&utm_source=google");
  const n=navegador({anterior:"si"});
  n.render();n.m.medir("sign_up");await n.m.prepararGoogle();
  assert.equal(n.nav.leerDecision(),null);assert.equal(n.llamadas,0);assert.equal(n.scripts.length,0);assert.equal(n.eventos.length,0);
  assert.equal(n.cola[0][0],"consent");assert.equal(n.cola[0][1],"default");
  assert.deepEqual(JSON.parse(JSON.stringify(n.cola[0][2])),{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
  assert(n.nav.guardarDecision(false));n.render();assert.equal(n.scripts.length,0);
  const anterior=navegador({anterior:"no"});anterior.render();assert.equal(anterior.nav.leerDecision(),"no");assert.equal(anterior.scripts.length,0);
  const noHost=navegador({cookies:{[c]:v},host:"usuario.linkes.bio"});noHost.render();noHost.m.medir("sign_up");assert.equal(noHost.scripts.length,0);
  const noRuta=navegador({cookies:{[c]:v},path:"/dashboard/administracion"});noRuta.render();noRuta.m.medir("sign_up");assert.equal(noRuta.scripts.length,0);
  const admin=navegador({cookies:{[c]:v,[x]:"1"}});admin.render();admin.m.medir("sign_up");await admin.m.prepararGoogle();assert.equal(admin.scripts.length,0);assert.equal(admin.llamadas,0);
  n.location.search="?gclid=ejemplo&utm_medium=cpc&code=secreto&email=persona%40example.test";
  assert(n.nav.guardarDecision(true));
  const permiso=n.nav.permisoActual();assert.match(permiso,/^si\.[0-9a-f]{32}$/);assert(n.nav.guardarDecision(true));assert.equal(n.nav.permisoActual(),permiso);
  n.jar.set(alta.altaGoogle,permiso);
  n.render();n.render();
  const cola=n.cola;
  const defaultIndex=cola.findIndex(a=>a[0]==="consent"&&a[1]==="default");
  const grantedIndex=cola.findIndex(a=>a[0]==="consent"&&a[1]==="update"&&a[2].ad_storage==="granted");
  const configIndex=cola.findIndex(a=>a[0]==="config");
  assert(defaultIndex<grantedIndex&&grantedIndex<configIndex);assert.equal(cola[grantedIndex][2].ad_personalization,"denied");
  assert.equal(n.scripts.length,1);assert.match(n.scripts[0].src,/G-181DBYJ8QZ$/);
  assert.equal(n.eventos.filter(a=>a[1]==="sign_up").length,1);assert.equal(n.eventos.find(a=>a[1]==="sign_up")[2].method,"google");
  assert.equal(n.eventos.filter(a=>a[1]==="page_view").length,1);
  assert.equal(cola[configIndex][2].send_page_view,false);assert.match(cola[configIndex][2].page_location,/gclid=ejemplo/);assert(!JSON.stringify(cola).includes("secreto"));assert(!JSON.stringify(cola).includes("persona@")&&!JSON.stringify(cola).includes("persona%40"));
  n.location.pathname="/auth";n.render();n.m.medir("sign_up");await n.m.prepararGoogle();assert.equal(n.llamadas,1);assert.equal(n.eventos.filter(a=>a[1]==="sign_up").length,2);
  n.location.pathname="/dashboard/editor";n.render();n.render();assert.equal(n.eventos.filter(a=>a[1]==="editor_abierto").length,1);
  n.jar.set("_ga","algo");n.jar.set("_gcl_aw","algo");n.sessionStorage.setItem(n.nav.checkoutPendiente,"pendiente");
  assert(n.nav.guardarDecision(false));n.handlers.storage({key:consentimiento.claveSincronizacion});
  assert.equal(n.nav.permisoActual(),null);assert.equal(n.recargas,1);assert.equal(n.jar.has("_ga"),false);assert.equal(n.jar.has("_gcl_aw"),false);assert.equal(n.sessionStorage.getItem(n.nav.checkoutPendiente),null);
  const antes=n.eventos.length;n.m.medir("primer_perfil_publicado");await n.m.prepararGoogle();assert.equal(n.eventos.length,antes);assert.equal(n.llamadas,1);
  assert.equal(n.cola.at(-1)[2].ad_storage,"denied");
  const falla=navegador({cookies:{[c]:v}});falla.render();falla.setBloqueo(true);assert.equal(falla.nav.guardarDecision(false),false);assert.equal(falla.nav.permisoActual(),null);falla.handlers.focus();assert.equal(falla.recargas,0);assert.equal(falla.nav.falloPersistencia(),true);
  const marcaVieja=navegador({cookies:{[c]:v,[alta.altaGoogle]:otro}});marcaVieja.render();assert(!marcaVieja.eventos.some(a=>a[1]==="sign_up"));
  const api=cargar("app/api/medicion/google/route.ts",{Response},{"next/server":{NextResponse},"@/lib/alta-google":alta,"@/lib/medicion/consentimiento":consentimiento});
  const req=(cookie="",origin="https://linkes.bio")=>new Request("https://linkes.bio/api/medicion/google",{method:"POST",headers:{host:"linkes.bio",origin,cookie}});
  assert.equal(api.POST(req()).headers.get("set-cookie"),null);
  assert.equal(api.POST(req(c+"=no")).headers.get("set-cookie"),null);
  assert.equal(api.POST(req(c+"="+v+"; "+x+"=1")).headers.get("set-cookie"),null);
  assert.equal(api.POST(req(c+"="+v,"https://otro.test")).status,403);
  const r=api.POST(req(c+"="+v));
  assert.equal(r.status,204);assert.match(r.cookies.get(alta.inicioGoogle).value,new RegExp(":"+v+"$"));assert.match(r.headers.get("set-cookie"),/HttpOnly/i);
  let usuario={id:"test",created_at:new Date().toISOString(),app_metadata:{provider:"google"}};
  const cb=cargar("app/(public)/auth/callback/route.ts",{process:{env:{LINKES_ADMIN_USER_ID:"admin"}}},{"next/server":{NextResponse},"@/lib/alta-google":alta,"@/lib/medicion/consentimiento":consentimiento,"@/lib/auth/ruta-interna":{rutaInterna:()=>"/onboarding"},"@/lib/supabase/server":{createClient:async()=>({auth:{exchangeCodeForSession:async()=>({error:null}),getUser:async()=>({data:{user:usuario},error:null})}})}});
  const callback=(valor,inicio=v)=>cb.GET(new NextRequest("https://linkes.bio/auth/callback?code=ficticio",{headers:{host:"linkes.bio",cookie:c+"="+valor+"; "+alta.inicioGoogle+"="+(Date.now()-5000)+":"+inicio}}));
  assert.equal((await callback(v)).cookies.get(alta.altaGoogle).value,v);
  assert.equal((await callback(otro)).cookies.get(alta.altaGoogle).value,"");
  assert.equal((await callback("no")).cookies.get(alta.altaGoogle).value,"");
  usuario={...usuario,id:"admin"};assert.equal((await callback(v)).cookies.get(alta.altaGoogle).value,"");
  usuario={...usuario,id:"test",created_at:new Date(t-100000).toISOString()};assert.equal((await callback(v)).cookies.get(alta.altaGoogle).value,"");
  console.log("OK Consent Mode V2: estados, orden, bloqueo, migración, retirada, URLs, OAuth y exclusiones.");
}
module.exports={cargar,navegador,consentimiento,alta,ga};
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1});
