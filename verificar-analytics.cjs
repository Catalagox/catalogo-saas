const assert=require('node:assert/strict'),fs=require('fs'),ts=require(process.cwd()+'/node_modules/typescript'),vm=require('vm')
function cargar(path,vars,imports){
 const source=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText
 const exports={}
 vm.runInNewContext(source,{exports,require:n=>imports[n],...vars})
 return exports
}
const alta=cargar('lib/alta-google.ts')
const t=Date.now()
for(const [inicio,delta,provider,ok] of [[t-5000,-2000,'google',true],[t-5000,-10000,'google',false],[t-650000,-1000,'google',false],[undefined,-2000,'google',false],[t-5000,-1000,'email',false],[t-5000,5000,'google',false]]){
 assert.equal(alta.esAltaGoogle(inicio?.toString(),{created_at:new Date(t+delta).toISOString(),app_metadata:{provider}},t),ok)
}
const noop=()=>{}
const location={hostname:'linkes.bio',pathname:'/onboarding',search:''}
let consent='no',calls=0
const window={addEventListener:noop}
const document={cookie:'',addEventListener:noop,createElement:()=>({}),head:{appendChild:noop}}
const m=cargar('components/analitica/Medicion.tsx',{location,window,document,process:{env:{}},localStorage:{getItem:()=>consent},URLSearchParams,URL,fetch:async()=>{calls++},AbortController,setTimeout,clearTimeout},{react:{useState:v=>[v,noop],useEffect:f=>f()},'next/navigation':{usePathname:()=>location.pathname},'@/lib/alta-google':alta})
async function test(){
 m.default();await m.prepararGoogle();assert.equal(calls,0);assert.equal(window.dataLayer,undefined)
 consent='si';location.hostname='localhost';m.default();assert.equal(window.dataLayer,undefined)
 location.hostname='linkes.bio';document.cookie='__Host-linkes-sin-ga=1';m.default();m.medir('sign_up');assert.equal(window.dataLayer,undefined)
 document.cookie=alta.altaGoogle+'=1';m.default();m.default()
 const events=()=>window.dataLayer.filter(x=>x[0]==='event')
 assert.deepEqual(Array.from(events()).map(x=>x[1]),['sign_up','page_view'])
 assert.equal(events()[0][2].method,'google')
 location.pathname='/dashboard/administracion';m.default();m.medir('sign_up');assert.equal(events().length,2)
 location.pathname='/auth';m.default();m.medir('sign_up');assert.equal(events().at(-1)[2].method,'email')
 await m.prepararGoogle();assert.equal(calls,1)
 location.pathname='/dashboard/editor';m.default();m.default();assert.equal(events().filter(x=>x[1]==='editor_abierto').length,1)
 console.log('OK', events().map(x=>x[1]))
}
test().catch(e=>{console.error(e);process.exitCode=1})
