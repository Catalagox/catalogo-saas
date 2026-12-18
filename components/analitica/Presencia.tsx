"use client";
import { useEffect,useState } from "react";
import { usePathname } from "next/navigation";
import { secciones } from "@/lib/secciones";

function enviar(cuenta:string,seccion:string|null){
 return fetch("/api/actividad",{method:"POST",headers:{"Content-Type":"application/json"},
 body:JSON.stringify({cuenta,seccion}),keepalive:true}).then(r=>r.ok).catch(()=>false);
}
export default function Presencia({preferencias=false}:{preferencias?:boolean}){
 const path=usePathname();
 const [cuenta,id]=useState("");
 const [activo,activar]=useState(false);
 const [mensaje,aviso]=useState("");
 const clave="linkes-presencia-1-"+cuenta;
 useEffect(()=>{
   if(path==="/privacidad"&&!preferencias)return;
   if(location.hostname!=="linkes.bio"||(!secciones[path]&&path!=="/privacidad"))return;
   let fin=false;
   let salir=()=>{};
   void import("@/lib/supabase/client").then(({supabase})=>{
     if(fin)return;
     const {data}=supabase.auth.onAuthStateChange((_,sesion)=>{
       const uid=sesion?.user.id||"";
       id(uid);
       try{activar(!!uid&&localStorage.getItem("linkes-presencia-1-"+uid)==="si")}catch{activar(false)}
     });
     salir=()=>data.subscription.unsubscribe();
   }).catch(()=>{});
   return ()=>{fin=true;salir()};
 },[path,preferencias]);
 useEffect(()=>{
   if(!cuenta)return;
   const sync=()=>{try{activar(localStorage.getItem(clave)==="si")}catch{activar(false)}};
   window.addEventListener("storage",sync);
   return ()=>window.removeEventListener("storage",sync);
 },[cuenta,clave]);
 useEffect(()=>{
   if(!cuenta||!activo||!secciones[path])return;
   let ultimo=Date.now();
   const gesto=()=>{ultimo=Date.now()};
   const pulso=()=>{
     if(document.hidden||Date.now()-ultimo>45000)return;
     try{if(localStorage.getItem(clave)==="si")void enviar(cuenta,secciones[path])}catch{}
   };
   pulso();
   const timer=setInterval(pulso,40000);
   const eventos=["pointerdown","keydown","scroll","focus"];
   eventos.forEach(e=>window.addEventListener(e,gesto,true));
   return ()=>{clearInterval(timer);eventos.forEach(e=>window.removeEventListener(e,gesto,true))};
 },[cuenta,clave,activo,path]);
 if(!preferencias||!cuenta||path!=="/privacidad")return null;
 return <div className="mt-4 rounded-xl bg-slate-100 p-4">
 <label className="flex items-start gap-3 font-semibold"><input className="mt-1 size-5 shrink-0 accent-emerald-700" type="checkbox" checked={activo} onChange={async e=>{
   const v=e.target.checked;
   try{localStorage.setItem(clave,v?"si":"no")}catch{aviso("No se pudo guardar la opción.");return}
   activar(v);aviso(v?"Activado en este navegador.":"Desactivado en este navegador.");
   if(!v&&!await enviar(cuenta,null))aviso("Medición detenida. No se pudo borrar la última sección de inmediato.");
 }}/>Compartir mi última sección con la administración de Linkes.bio en este navegador</label>
 <span role="status" className="text-sm">{mensaje}</span></div>
}
