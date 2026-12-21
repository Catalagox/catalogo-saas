"use client";
import { useEffect, useState } from "react";
import { articulo } from "@/lib/compra-ga";
import { altaGoogle } from "@/lib/alta-google";
import { usePathname } from "next/navigation";

type Evento="plantilla_seleccionada"|"usuario_elegido"|"registro_click"|"registro_enviado"|"sign_up"|"google_inicio"|"plantillas_vistas"|"editor_abierto"|"perfil_publicado"|"primer_perfil_publicado"|"planes_vistos";
const clave="linkes-ga-consent-v1";
const id=process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "G-181DBYJ8QZ";
const rutas=new Set(["/","/perfil","/inicio-linkes","/contacto","/crear-pagina-web","/crear-pagina-web/plantillas","/suscripcion","/suscripcion/perfiles","/suscripcion/perfil-plus","/sobre-nosotros","/privacidad","/terminos","/auth","/onboarding","/elegir-plantilla","/dashboard","/dashboard/plantillas","/dashboard/editor","/dashboard/perfil-plus"]);
function permitida(path:string){
 return location.hostname==="linkes.bio" && rutas.has(path) && /^G-[A-Z0-9]+$/.test(id);
}
function marca(nombre:string){
 return document.cookie.split(";").some(item=>item.trim()===nombre+"=1");
}
function habilitada(path:string){
 return permitida(path) && eleccion()==="si" && !marca("__Host-linkes-sin-ga");
}
export async function prepararGoogle(){
 try {
  if(!habilitada(location.pathname))return;
  medir("google_inicio");
  const control=new AbortController();
  const timer=setTimeout(()=>control.abort(),1200);
  try {
   await fetch("/api/medicion/google",{method:"POST",signal:control.signal,cache:"no-store"});
  } finally { clearTimeout(timer); }
 } catch { /* El acceso siempre continúa aunque falle la medición. */ }
}
function eleccion(){try{return localStorage.getItem(clave)}catch{return null}}
function tag(...args:unknown[]){
 const w=window as Window & {dataLayer?:unknown[]};
 (w.dataLayer ||= []).push(arguments);
}
function ubicacion(path:string){return "https://linkes.bio"+(path==="/inicio-linkes"?"/perfil":path)}
let cargado=false;
let anterior="";
function activar(path:string){
 if(cargado) return;
 cargado=true;
 tag("js",new Date());
 let ref="";
 try{ ref=new URL(document.referrer).origin+"/"; }catch{}
 const opciones:Record<string,unknown>={send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:ubicacion(path),page_referrer:ref};
 const params=new URLSearchParams(location.search);
 for(const k of ["source","medium","name"]){
   const value=params.get(k==="name"?"utm_campaign":"utm_"+k);
   if(value && /^[\w.-]{1,80}$/.test(value)) opciones["campaign_"+k]=value;
 }
 tag("config",id,opciones);
 const script=document.createElement("script");
 script.async=true;
 script.src="https://www.googletagmanager.com/gtag/js?id="+id;
 document.head.appendChild(script);
}
export function medir(nombre:Evento, metodo:"email"|"google"="email"){
 try{
  if(!habilitada(location.pathname))return;
  activar(location.pathname);
  tag("event",nombre,{send_to:id,page_location:ubicacion(location.pathname),...(nombre==="sign_up"?{method:metodo}:{})});
 }catch{ /* La medición no debe interrumpir el registro o la publicación. */ }
}
const pendiente = "linkes-ga-checkout-v1";
const verificando = new Set<string>();

export function iniciarCheckout(datos?: {sesion:string; plan:string; centavos:number} | null) {
 try {
  if (!datos || !habilitada(location.pathname) || !/^cs_live_[a-zA-Z0-9]{10,200}$/.test(datos.sesion)) return;
  const compra = articulo(datos.plan,datos.centavos);
  if (!compra) return;
  activar(location.pathname);
  sessionStorage.setItem(pendiente, JSON.stringify({sesion:datos.sesion, inicio:Date.now()}));
  tag("event","begin_checkout",{...compra,send_to:id,page_location:ubicacion(location.pathname)});
 } catch { /* La analítica no debe impedir la redirección a Stripe. */ }
}

async function verificarCompra() {
 let sesion = "";
 try {
  const guardado = sessionStorage.getItem(pendiente);
  if (!guardado) return;
  const datos = JSON.parse(guardado);
  if (!Number.isFinite(datos.inicio) || Date.now()-datos.inicio > 86400000) {
   sessionStorage.removeItem(pendiente);
   return;
  }
  if (!datos.sesion || verificando.has(datos.sesion)) return;
  sesion = datos.sesion;
  verificando.add(sesion);
  for (const espera of [0,2500,6000]) {
   if (espera) await new Promise(resolve=>setTimeout(resolve,espera));
   const vigente = () => habilitada(location.pathname) && sessionStorage.getItem(pendiente) === guardado;
   if (!vigente()) return;
   const res = await fetch("/api/medicion/compra",{
    method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({sesion})
   });
   if (res.status === 204) {
    if (vigente()) sessionStorage.removeItem(pendiente);
    return;
   }
   if (res.status === 202 || !res.ok) continue;
   const {plan,centavos,transaccion} = await res.json();
   const compra = articulo(plan,centavos);
   if (!compra || !/^[a-f0-9]{32}$/.test(transaccion) || !vigente()) return;
   sessionStorage.removeItem(pendiente);
   tag("event","purchase",{...compra,transaction_id:transaccion,send_to:id,page_location:ubicacion(location.pathname)});
   return;
  }
 } catch { /* Se puede reintentar al volver al panel. */ }
 finally { if (sesion) verificando.delete(sesion); }
}

export default function Medicion(){
 const path=usePathname();
 const [decision,setDecision]=useState<string|null>("inicio");
 useEffect(()=>{
   function sincronizar(e:StorageEvent){
     if(e.key!==clave && e.key!==null)return;
     const nueva=eleccion();
     if(nueva!=="si")try{sessionStorage.removeItem(pendiente)}catch{}
     if(cargado && nueva!=="si")location.reload();
     else setDecision(nueva);
   }
   window.addEventListener("storage",sincronizar);
   return ()=>window.removeEventListener("storage",sincronizar);
 },[]);
 const [editar,setEditar]=useState(false);
 const [visible,setVisible]=useState(false);
 useEffect(()=>{
   const ok=permitida(path);
   setVisible(ok);
   setDecision(eleccion());
   setEditar(false);
   if(!ok){anterior="";return}
   const click=(ev:MouseEvent)=>{
    const a=ev.target instanceof Element?ev.target.closest("a"):null;
    if(a && a.origin===location.origin && a.pathname==="/auth" && new URL(a.href).searchParams.get("modo")==="registro")medir("registro_click");
   };
   document.addEventListener("click",click,true);
   return ()=>document.removeEventListener("click",click,true);
 },[path]);
 useEffect(()=>{
   const habilitar=habilitada(path);
   Object.assign(window,{["ga-disable-"+id]:!habilitar});
   if(!habilitar){
     anterior="";
     return;
   }
   if(marca(altaGoogle)){
     document.cookie=altaGoogle+"=; Max-Age=0; Secure; SameSite=Lax; Path=/";
     medir("sign_up","google");
   }
   if(anterior===path)return;
   activar(path);
   tag("event","page_view",{send_to:id,page_location:ubicacion(path),page_title:path,...(anterior?{page_referrer:ubicacion(anterior)}:{})});
   anterior=path;
   if(path==="/dashboard"||path==="/dashboard/perfil-plus") void verificarCompra();
   if(path==="/onboarding"||path.endsWith("/plantillas")||path==="/elegir-plantilla") medir("plantillas_vistas");
   if(path==="/dashboard/editor")medir("editor_abierto");
   if(path.startsWith("/suscripcion"))medir("planes_vistos");
 },[path,decision]);
 function elegir(valor:string){
   try{localStorage.setItem(clave,valor)}catch{}
   setDecision(valor);setEditar(false);
   if(valor==="no"){
     try{sessionStorage.removeItem(pendiente)}catch{}
     Object.assign(window,{["ga-disable-"+id]:true});
     try {
       for(const item of document.cookie.split(";")){
         const key=item.trim().split("=")[0];
         if(/^_ga(_[a-zA-Z0-9]+)?$/.test(key)){
           for(const scope of ["","; Domain=linkes.bio"]){
             document.cookie=key+"=; Max-Age=0; Path=/"+scope;
           }
         }
       }
     }catch{}
     if(cargado) location.reload();
   }else{
     Object.assign(window,{["ga-disable-"+id]:!habilitada(path)});
   }
 }
 if(!visible||!permitida(path)||decision==="inicio")return null;
 if(decision&&!editar)return path==="/privacidad"?<button onClick={()=>setEditar(true)} className="fixed bottom-4 left-4 z-[150] rounded-full bg-black px-4 py-3 text-sm text-white">Preferencias de cookies</button>:null;
 return <aside aria-label="Cookies opcionales" className="fixed bottom-3 left-3 z-[160] max-h-[80dvh] overflow-y-auto max-w-sm rounded-2xl border border-white/20 bg-zinc-950 p-4 text-sm text-white shadow-xl" style={{width:"min(380px, calc(100vw - 24px))"}}>
 <strong>Cookies opcionales</strong>
 <p className="my-2 text-zinc-200">Usamos cookies de terceros para analizar el tráfico y mejorar Linkes.bio. Puedes cambiar tu elección en <a className="underline" href="/privacidad">Privacidad</a>.</p>
 <div className="flex gap-2">{["no","si"].map(v=><button key={v} type="button" onClick={()=>elegir(v)} className="flex-1 rounded-full border border-zinc-500 py-2 font-semibold hover:border-emerald-400">{v==="si"?"Aceptar":"Rechazar"}</button>)}</div></aside>
}
