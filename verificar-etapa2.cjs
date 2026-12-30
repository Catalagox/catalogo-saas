const assert=require("node:assert/strict");
const {cargar,navegador,consentimiento,ga}=require("./verificar-analytics.cjs");
const c=consentimiento.cookieConsentimiento, permiso="si."+"a".repeat(32);
const sesion='cs_live_ejemplo123456789'
const cuenta={id:'prueba'}
const pago={id:sesion,livemode:true,mode:'subscription',currency:'usd',status:'complete',payment_status:'paid',amount_total:500,created:Math.floor(Date.now()/1000),metadata:{supabaseUserId:cuenta.id,planKey:'basic_monthly'},line_items:{data:[{amount_total:500,quantity:1,price:{recurring:{interval:'month'}}}]}}
let respuesta=pago
class StripeSimulado {checkout={sessions:{retrieve:async()=>respuesta}}}
const db={auth:{getUser:async()=>({data:{user:cuenta}})},from:()=>db,select:()=>db,eq:()=>db,maybeSingle:async()=>({data:{id:'perfil',stripe_customer_id:'cliente'}})}
const api=cargar('app/api/medicion/compra/route.ts',{Response,process:{env:{STRIPE_SECRET_KEY:'simulada'}}},{stripe:{default:StripeSimulado},'node:crypto':require('node:crypto'),'@/lib/supabase/server':{createClient:async()=>db},'@/lib/compra-ga':ga,'@/lib/medicion/consentimiento':consentimiento})
const post=async(body=JSON.stringify({sesion}), cookie=c+"="+permiso)=>api.POST(new Request('https://linkes.bio/api/medicion/compra',{method:'POST',headers:{host:'linkes.bio',origin:'https://linkes.bio',cookie},body}))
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
 assert.equal((await post(undefined,"")).status,204)
 assert.equal((await post(undefined,c+"=no")).status,204)
 const n=navegador({path:"/suscripcion",fetch:async(_,cfg)=>post(cfg.body,n.document.cookie)})
 n.render();n.m.iniciarCheckout(info);assert.equal(n.sessionStorage.datos.size,0)
 const admin=navegador({path:"/suscripcion",cookies:{[c]:permiso,[consentimiento.cookieSinGA]:"1"}})
 admin.render();admin.m.iniciarCheckout(info);assert.equal(admin.sessionStorage.datos.size,0)
 n.nav.guardarDecision(true);n.render();n.m.iniciarCheckout(undefined);assert.equal(n.sessionStorage.datos.size,0)
 n.m.iniciarCheckout(info);assert.equal(n.sessionStorage.datos.size,1)
 n.location.pathname='/dashboard';n.render();n.render()
 await new Promise(r=>setTimeout(r,30))
 n.location.pathname='/dashboard/perfil-plus';n.render()
 const eventos=n.eventos
 assert.equal(eventos.filter(x=>x[1]==='begin_checkout').length,1)
 const compras=eventos.filter(x=>x[1]==='purchase')
 assert.equal(compras.length,1);assert.equal(compras[0][2].value,5)
 assert.equal(JSON.stringify(eventos).includes(sesion),false)
 assert.equal(n.sessionStorage.datos.size,0)
 const viejo=navegador({path:"/dashboard",cookies:{[c]:permiso},fetch:async()=>{throw Error("No debía consultar")}})
 viejo.sessionStorage.setItem(viejo.nav.checkoutPendiente,JSON.stringify({sesion,inicio:Date.now(),permiso:"si."+"b".repeat(32)}))
 viejo.render();assert.equal(viejo.llamadas,0);assert.equal(viejo.sessionStorage.getItem(viejo.nav.checkoutPendiente),null)
 console.log('OK Etapa 2: pruebas simuladas sin pagos ni llamadas externas.')
}
test().catch(e=>{console.error(e);process.exitCode=1})
