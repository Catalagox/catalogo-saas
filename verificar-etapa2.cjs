const assert=require('node:assert/strict'),fs=require('fs'),ts=require(process.cwd()+'/node_modules/typescript'),vm=require('vm')
function cargar(path,vars,imports){
 const source=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText
 const exports={}
 vm.runInNewContext(source,{exports,require:n=>imports[n],...vars})
 return exports
}
const alta=cargar('lib/alta-google.ts')
const ga=cargar('lib/compra-ga.ts')
const sesion='cs_live_ejemplo123456789'
const cuenta={id:'prueba'}
const pago={id:sesion,livemode:true,mode:'subscription',currency:'usd',status:'complete',payment_status:'paid',amount_total:500,created:Math.floor(Date.now()/1000),metadata:{supabaseUserId:cuenta.id,planKey:'basic_monthly'},line_items:{data:[{amount_total:500,quantity:1,price:{recurring:{interval:'month'}}}]}}
let respuesta=pago
class StripeSimulado {checkout={sessions:{retrieve:async()=>respuesta}}}
const db={auth:{getUser:async()=>({data:{user:cuenta}})},from:()=>db,select:()=>db,eq:()=>db,maybeSingle:async()=>({data:{id:'perfil',stripe_customer_id:'cliente'}})}
const api=cargar('app/api/medicion/compra/route.ts',{Response,process:{env:{STRIPE_SECRET_KEY:'simulada'}}},{stripe:{default:StripeSimulado},'node:crypto':require('node:crypto'),'@/lib/supabase/server':{createClient:async()=>db},'@/lib/compra-ga':ga})
const post=async(body=JSON.stringify({sesion}))=>api.POST(new Request('https://linkes.bio/api/medicion/compra',{method:'POST',headers:{host:'linkes.bio',origin:'https://linkes.bio'},body}))
const noop=()=>{}
const window={addEventListener:noop}
const location={hostname:'linkes.bio',pathname:'/suscripcion',search:''}
const document={cookie:'',addEventListener:noop,createElement:()=>({}),head:{appendChild:noop}}
let consent='no'
const datos=new Map()
const sessionStorage={getItem:k=>datos.get(k),setItem:(k,v)=>datos.set(k,v),removeItem:k=>datos.delete(k)}
const m=cargar('components/analitica/Medicion.tsx',{location,window,document,process:{env:{}},sessionStorage,localStorage:{getItem:()=>consent},URLSearchParams,URL,fetch:async(_,cfg)=>post(cfg.body),setTimeout},{react:{useState:v=>[v,noop],useEffect:f=>f()},'next/navigation':{usePathname:()=>location.pathname},'@/lib/alta-google':alta,'@/lib/compra-ga':ga})
async function test(){
 assert.equal(ga.checkoutGA({livemode:false},'basic_monthly',500),null)
 for(const [cambio,status] of [[{payment_status:'unpaid'},202],[{status:'expired'},204],[{amount_total:0},204],[{livemode:false},204],[{metadata:{supabaseUserId:'otro',planKey:'basic_monthly'}},204],[{metadata:{productoCatalagox:'perfil_plus',perfilCatalogoId:'otro'},customer:'cliente'},204]]){
  respuesta={...pago,...cambio}
  assert.equal((await post()).status,status)
 }
 respuesta={...pago,metadata:{productoCatalagox:'perfil_plus',perfilCatalogoId:'perfil'},customer:'cliente'}
 assert.equal((await (await post()).json()).plan,'perfil_plus_mensual')
 respuesta=pago
 const info=ga.checkoutGA(pago,'basic_monthly',500)
 m.default();m.iniciarCheckout(info);assert.equal(datos.size,0)
 consent='si';document.cookie='__Host-linkes-sin-ga=1';m.default();m.iniciarCheckout(info);assert.equal(datos.size,0)
 document.cookie='';m.default();m.iniciarCheckout(undefined);assert.equal(datos.size,0)
 m.iniciarCheckout(info);assert.equal(datos.size,1)
 location.pathname='/dashboard';m.default();m.default()
 await new Promise(r=>setTimeout(r,30))
 location.pathname='/dashboard/perfil-plus';m.default()
 const eventos=Array.from(window.dataLayer).filter(x=>x[0]==='event')
 assert.equal(eventos.filter(x=>x[1]==='begin_checkout').length,1)
 const compras=eventos.filter(x=>x[1]==='purchase')
 assert.equal(compras.length,1);assert.equal(compras[0][2].value,5)
 assert.equal(JSON.stringify(eventos).includes(sesion),false)
 assert.equal(datos.size,0)
 console.log('OK Etapa 2: pruebas simuladas sin pagos ni llamadas externas.')
}
test().catch(e=>{console.error(e);process.exitCode=1})
