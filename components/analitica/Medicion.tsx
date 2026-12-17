"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Evento="registro_click"|"registro_enviado"|"sign_up"|"google_inicio"|"plantillas_vistas"|"editor_abierto"|"perfil_publicado"|"primer_perfil_publicado"|"planes_vistos";
const clave="linkes-ga-consent-v1";
const id=process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "G-181DBYJ8QZ";
const rutas=new Set(["/","/perfil","/inicio-linkes","/contacto","/crear-pagina-web","/crear-pagina-web/plantillas","/suscripcion","/suscripcion/perfiles","/suscripcion/perfil-plus","/sobre-nosotros","/privacidad","/terminos","/auth","/onboarding","/elegir-plantilla","/dashboard","/dashboard/plantillas","/dashboard/editor"]);
function permitida(path:string){
 return location.hostname==="linkes.bio" && rutas.has(path) && /^G-[A-Z0-9]+$/.test(id);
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
export function medir(nombre:Evento){
 try{
  if(!permitida(location.pathname)||eleccion()!=="si")return;
  activar(location.pathname);
  tag("event",nombre,{send_to:id,page_location:ubicacion(location.pathname),...(nombre==="sign_up"?{method:"email"}:{})});
 }catch{ /* La medición no debe interrumpir el registro o la publicación. */ }
}
export default function Medicion(){
 const path=usePathname();
 const [decision,setDecision]=useState<string|null>("inicio");
 const [editar,setEditar]=useState(false);
 const [visible,setVisible]=useState(false);
 useEffect(()=>{
   const ok=permitida(path);
   setVisible(ok);
   setDecision(eleccion());
   if(!ok){anterior="";return}
   const click=(ev:MouseEvent)=>{
    const a=ev.target instanceof Element?ev.target.closest("a"):null;
    if(a && a.origin===location.origin && a.pathname==="/auth" && new URL(a.href).searchParams.get("modo")==="registro")medir("registro_click");
   };
   document.addEventListener("click",click,true);
   return ()=>document.removeEventListener("click",click,true);
 },[path]);
 useEffect(()=>{
   if(!permitida(path)||eleccion()!=="si"||anterior===path)return;
   activar(path);
   tag("event","page_view",{send_to:id,page_location:ubicacion(path),page_title:path,...(anterior?{page_referrer:ubicacion(anterior)}:{})});
   anterior=path;
   if(path.endsWith("/plantillas")||path==="/elegir-plantilla") medir("plantillas_vistas");
   if(path==="/dashboard/editor")medir("editor_abierto");
   if(path.startsWith("/suscripcion"))medir("planes_vistos");
 },[path,decision]);
 function elegir(valor:string){
   try{localStorage.setItem(clave,valor)}catch{}
   setDecision(valor);setEditar(false);
   if(valor==="no" && cargado) location.reload();
 }
 if(!visible||!permitida(path)||decision==="inicio")return null;
 if(decision&&!editar)return path==="/privacidad"?<button onClick={()=>setEditar(true)} className="fixed bottom-4 left-4 z-[150] rounded-full bg-black px-4 py-3 text-sm text-white">Preferencias de Analytics</button>:null;
 return <aside aria-label="Preferencias de Google Analytics" className="fixed bottom-3 left-3 z-[160] max-w-sm rounded-2xl border border-white/20 bg-zinc-950 p-4 text-sm text-white shadow-xl" style={{width:"min(380px, calc(100vw - 24px))"}}>
 <strong>¿Nos ayudás a mejorar Linkes.bio?</strong>
 <p className="my-2 text-zinc-200">Con tu permiso usamos cookies de Google Analytics para medir visitas, registros y publicaciones. Podés cambiar tu elección en <a className="underline" href="/privacidad">Privacidad</a>.</p>
 <div className="flex gap-2">{["no","si"].map(v=><button key={v} type="button" onClick={()=>elegir(v)} className="flex-1 rounded-full border border-zinc-500 py-2 font-semibold hover:border-emerald-400">{v==="si"?"Aceptar":"Rechazar"}</button>)}</div></aside>
}
