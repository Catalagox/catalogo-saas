"use client";
import { useEffect, useState } from "react";
import { Cookie, Settings2, LockKeyhole } from "lucide-react";
import { claveSincronizacion, urlMedicion, valorCookie } from "@/lib/medicion/consentimiento";
import { idGoogle as id, checkoutPendiente as pendiente, tag, prepararConsentimiento, actualizarConsentimiento, leerDecision, permisoActual, guardarDecision, migrarPreferenciaAnterior, limpiarMedicion, falloPersistencia } from "@/lib/medicion/navegador";
import { articulo } from "@/lib/compra-ga";
import { altaGoogle } from "@/lib/alta-google";
import { usePathname } from "next/navigation";

type Evento="plantilla_seleccionada"|"usuario_elegido"|"registro_click"|"registro_enviado"|"sign_up"|"google_inicio"|"plantillas_vistas"|"editor_abierto"|"perfil_publicado"|"primer_perfil_publicado"|"planes_vistos";
const rutas=new Set(["/","/perfil","/inicio-linkes","/contacto","/crear-pagina-web","/crear-pagina-web/plantillas","/suscripcion","/suscripcion/perfiles","/suscripcion/perfil-plus","/sobre-nosotros","/privacidad","/terminos","/auth","/onboarding","/elegir-plantilla","/dashboard","/dashboard/plantillas","/dashboard/editor","/dashboard/perfil-plus"]);
function permitida(path:string){
 return location.hostname==="linkes.bio" && rutas.has(path) && /^G-[A-Z0-9]+$/.test(id);
}
function habilitada(path:string){
 return permitida(path) && !!permisoActual();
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
function ubicacion(path:string){return urlMedicion(path, location.pathname === path ? location.search : "")}
let cargado=false;
let permisoCargado:string|null=null;
let recargando=false;
let anterior="";
function activar(path:string){
 if(cargado || !habilitada(path)) return;
 actualizarConsentimiento(true);
 cargado=true;
 permisoCargado=permisoActual();
 tag("js",new Date());
 let ref="";
 try{ ref=new URL(document.referrer).origin+"/"; }catch{}
 const opciones:Record<string,unknown>={send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:ubicacion(path),page_referrer:ref,page_title:path};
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
const verificando = new Set<string>();

export function iniciarCheckout(datos?: {sesion:string; plan:string; centavos:number} | null) {
 try {
  if (!datos || !habilitada(location.pathname) || !/^cs_live_[a-zA-Z0-9]{10,200}$/.test(datos.sesion)) return;
  const compra = articulo(datos.plan,datos.centavos);
  if (!compra) return;
  activar(location.pathname);
  sessionStorage.setItem(pendiente, JSON.stringify({sesion:datos.sesion, inicio:Date.now(), permiso:permisoActual()}));
  tag("event","begin_checkout",{...compra,send_to:id,page_location:ubicacion(location.pathname)});
 } catch { /* La analítica no debe impedir la redirección a Stripe. */ }
}

async function verificarCompra() {
 let sesion = "";
 try {
  const guardado = sessionStorage.getItem(pendiente);
  if (!guardado) return;
  const datos = JSON.parse(guardado);
  if (!Number.isFinite(datos.inicio) || Date.now()-datos.inicio > 86400000 || !datos.permiso || datos.permiso !== permisoActual()) {
   sessionStorage.removeItem(pendiente);
   return;
  }
  if (!datos.sesion || verificando.has(datos.sesion)) return;
  sesion = datos.sesion;
  verificando.add(sesion);
  for (const espera of [0,2500,6000]) {
   if (espera) await new Promise(resolve=>setTimeout(resolve,espera));
   const vigente = () => habilitada(location.pathname) && permisoActual() === datos.permiso && sessionStorage.getItem(pendiente) === guardado;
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

// Enlace reutilizable desde Privacidad. No altera los permisos de correo.
export function PreferenciasCookies() {
  return <button type="button"
    onClick={() => { if (location.hostname === "linkes.bio") window.dispatchEvent(new Event("linkes:preferencias-cookies")); else location.assign("https://linkes.bio/privacidad#cookies"); }}
    className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
    <Settings2 size={18} aria-hidden="true"/> Preferencias de cookies
  </button>;
}

export default function Medicion(){
 const path=usePathname();
 const [decision,setDecision]=useState<string|null>("inicio");
 const [editar,setEditar]=useState(false);
 const [aceptaPersonalizado,setAceptaPersonalizado]=useState(false);
 const [visible,setVisible]=useState(false);
 const [error,setError]=useState("");

 function detener(){
   actualizarConsentimiento(false);
   limpiarMedicion();
   anterior="";
   // El script de terceros ya ejecutado no se puede descargar de forma fiable.
   // Recargar únicamente si existió una sesión de medición.
   if(cargado && !recargando && !falloPersistencia()) { recargando=true; location.reload(); }
 }

 useEffect(()=>{
   if(location.hostname!=="linkes.bio")return;
   function sincronizar(){
     const nueva=leerDecision();
     setDecision(nueva);
     if (!permitida(location.pathname)) return;
     if (!permisoActual() || (cargado && permisoCargado !== permisoActual())) {
       if(cargado) detener();
       else actualizarConsentimiento(false);
     }
   }
   function almacenamiento(e:StorageEvent){
     if(e.key===claveSincronizacion || e.key===null) sincronizar();
   }
   function abrir(){
     if(!permitida(location.pathname))return;
     setAceptaPersonalizado(!!leerDecision()?.startsWith("si."));
     setEditar(true);
     setError("");
   }
   window.addEventListener("storage",almacenamiento);
   window.addEventListener("focus",sincronizar);
   window.addEventListener("pageshow",sincronizar);
   document.addEventListener("visibilitychange",sincronizar);
   window.addEventListener("linkes:preferencias-cookies",abrir);
   return ()=>{
     window.removeEventListener("storage",almacenamiento);
     window.removeEventListener("focus",sincronizar);
     window.removeEventListener("pageshow",sincronizar);
     document.removeEventListener("visibilitychange",sincronizar);
     window.removeEventListener("linkes:preferencias-cookies",abrir);
   };
 },[]);

 useEffect(()=>{
   const ok=permitida(path);
   setVisible(ok);
   setEditar(false);
   setError("");
   if(!ok){
     anterior="";
     // No dejar etiquetas activas al cambiar a páginas públicas de clientes
     // o rutas no incluidas en la medición de la plataforma.
     if(cargado && !recargando){
       actualizarConsentimiento(false);
       recargando=true;
       location.reload();
     }
     return;
   }
   prepararConsentimiento();
   migrarPreferenciaAnterior();
   setDecision(leerDecision());
   if(!permisoActual()){
     // Limpiar cookies de la implementación anterior sin convertir un sí antiguo
     // en autorización para publicidad.
     limpiarMedicion();
     actualizarConsentimiento(false);
   }
   const click=(ev:MouseEvent)=>{
    const a=ev.target instanceof Element?ev.target.closest("a"):null;
    if(a && a.origin===location.origin && a.pathname==="/auth" && new URL(a.href).searchParams.get("modo")==="registro")medir("registro_click");
   };
   document.addEventListener("click",click,true);
   return ()=>document.removeEventListener("click",click,true);
 },[path]);

 useEffect(()=>{
   if(!permitida(path))return;
   if(!habilitada(path)){
     anterior="";
     actualizarConsentimiento(false);
     if(cargado) detener();
     return;
   }
   if(cargado && permisoCargado !== permisoActual()){ detener(); return; }
   actualizarConsentimiento(true);
   activar(path);
   const marca=valorCookie(document.cookie,altaGoogle);
   if(marca){
     document.cookie=altaGoogle+"=; Max-Age=0; Secure; SameSite=Lax; Path=/";
     if(marca===permisoActual()) medir("sign_up","google");
   }
   if(anterior===path)return;
   tag("event","page_view",{send_to:id,page_location:ubicacion(path),page_title:path,...(anterior?{page_referrer:urlMedicion(anterior)}:{})});
   anterior=path;
   if(path==="/dashboard"||path==="/dashboard/perfil-plus") void verificarCompra();
   if(path==="/onboarding"||path.endsWith("/plantillas")||path==="/elegir-plantilla") medir("plantillas_vistas");
   if(path==="/dashboard/editor")medir("editor_abierto");
   if(path.startsWith("/suscripcion"))medir("planes_vistos");
 },[path,decision]);

 function elegir(acepta:boolean){
   setError("");
   if(!guardarDecision(acepta)){
     detener();
     setDecision("no");
     setEditar(true);
     setError("No se pudo guardar la preferencia en este navegador. La medición queda desactivada.");
     return;
   }
   setDecision(leerDecision());
   setEditar(false);
   if(!acepta) detener();
   else if(habilitada(path) && (!cargado || permisoCargado === permisoActual())) actualizarConsentimiento(true);
 }

 if(!visible||!permitida(path)||decision==="inicio")return null;
 if(decision&&!editar)return null;
 const boton="min-h-11 flex-1 rounded-lg border border-[#537461] bg-transparent px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ed760]";
 return <aside aria-labelledby="linkes-cookies-titulo" className="linkes-aviso-cookies fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-3 right-3 z-[160] max-h-[calc(100dvh-32px)] overflow-y-auto overscroll-contain rounded-xl border border-[#39463c] bg-[#101713] p-4 text-white shadow-2xl sm:right-auto sm:w-[400px]">
   <div className="flex items-center gap-3">
     <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#1ed760]/15 text-[#1ed760]"><Cookie size={21} aria-hidden="true"/></div>
     <h2 id="linkes-cookies-titulo" className="min-w-0 text-lg font-semibold leading-tight">{editar?"Preferencias de cookies":"Utilizamos cookies"}</h2>
   </div>
   <p className="mt-3 text-sm leading-relaxed text-[#dce5df]">{editar?"Con tu permiso usamos Google Analytics y Google Ads para medir visitas, registros, publicaciones y resultados de nuestros anuncios. No usamos este permiso para personalizar anuncios. Puedes rechazarlo y seguir usando Linkes.bio.":"Usamos cookies propias y de terceros para el funcionamiento del sitio, analizar su uso y medir nuestros anuncios. Puedes rechazar las opcionales."}</p>
   <a className="mt-2 inline-block text-xs font-medium text-[#b7c6bb] underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ed760]" href="/privacidad#cookies">Política de cookies</a>
   {editar&&<div className="mt-4 space-y-2">
     <div className="flex items-center gap-3 rounded-lg border border-white/10 p-3">
       <LockKeyhole size={18} className="shrink-0 text-[#b7c6bb]" aria-hidden="true"/>
       <div className="min-w-0 flex-1">
         <p className="text-sm font-semibold">Necesarias</p>
         <p className="text-xs text-[#b7c6bb]">Sesión, seguridad y preferencias</p>
       </div>
       <span className="text-xs font-medium text-[#b7c6bb]">Siempre activas</span>
     </div>
     <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-white/15 p-3">
       <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[#1ed760]" checked={aceptaPersonalizado} onChange={e=>setAceptaPersonalizado(e.target.checked)}/>
       <span className="min-w-0"><span className="block text-sm font-semibold">Medición de visitas y campañas</span><span className="mt-1 block text-xs leading-relaxed text-[#b7c6bb]">Analytics y Google Ads están vinculados. Permite medir el uso y las conversiones, sin publicidad personalizada.</span></span>
     </label>
   </div>}
   <div className="mt-3 flex flex-wrap gap-2">
     <button type="button" onClick={()=>elegir(false)} className={boton}>Rechazar</button>
     <button type="button" onClick={()=>elegir(true)} className={boton}>Aceptar</button>
   </div>
   {editar
     ? <button type="button" className="mt-2 min-h-11 w-full rounded-lg bg-[#1ed760] px-3 py-2 text-sm font-bold text-[#091912] hover:bg-[#42e17d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ed760]" onClick={()=>elegir(aceptaPersonalizado)}>Guardar preferencias</button>
     : <button type="button" className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-[#dce5df] underline underline-offset-4 hover:text-[#1ed760] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ed760]" onClick={()=>{setAceptaPersonalizado(!!leerDecision()?.startsWith("si."));setEditar(true);}}><Settings2 size={16} aria-hidden="true"/> Configurar cookies</button>}
   {error&&<p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
   {editar&&<p className="mt-2 text-xs leading-relaxed text-[#b7c6bb]">Puedes cambiar tu elección en Privacidad y cookies. No afecta tus preferencias de correo.</p>}
 </aside>;
}
