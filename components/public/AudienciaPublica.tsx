"use client";
import { useEffect,useRef,useState } from "react";
import { fuenteDeVisita, esTokenDiario, urlQrMarcada } from "@/lib/analitica/audiencia";
import type { Tipo } from "@/lib/analitica/metricas";

type Preferencia="aceptar"|"rechazar"|null;
function privacidadActiva() {
  return navigator.doNotTrack==="1" || (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true;
}

export default function AudienciaPublica({slug,tipo}:{slug:string;tipo:Tipo}) {
  const clave="linkes:audiencia:permiso:v1:"+slug;
  const claveToken="linkes:audiencia:dia:v1:"+slug;
  const [preferencia,setPreferencia]=useState<Preferencia>(null);
  const [lista,setLista]=useState(false);
  const [editar,setEditar]=useState(false);
  const [privado,setPrivado]=useState(false);
  const enviado=useRef(false);
  useEffect(()=>{
    enviado.current=false;
    if(privacidadActiva()){
      setPrivado(true);setPreferencia("rechazar");
      try {localStorage.removeItem(claveToken);} catch {}
      setLista(true);return;
    }
    setPrivado(false);
    try {
      const p=localStorage.getItem(clave);
      setPreferencia(p==="aceptar"||p==="rechazar"?p:null);
      if(p!=="aceptar")localStorage.removeItem(claveToken);
    } catch {setPreferencia(null);}
    setLista(true);
  },[clave,claveToken]);
  useEffect(()=>{
    if(!lista||preferencia!=="aceptar"||enviado.current||privado||privacidadActiva())return;
    try {
      const dia=new Date().toISOString().slice(0,10);
      let token:string|undefined;
      try {
        const anterior=JSON.parse(localStorage.getItem(claveToken)??"null");
        if(anterior?.dia===dia&&esTokenDiario(anterior.id))token=anterior.id;
      } catch {}
      if(!token) {
        token=crypto.randomUUID();
        // Conservar solo el token de hoy; sin identificador permanente.
        try {localStorage.setItem(claveToken,JSON.stringify({dia,id:token}));}catch {}
      }
      enviado.current=true;
      const fuente=fuenteDeVisita(document.referrer,location.origin,urlQrMarcada(new URLSearchParams(location.search).get("qr")));
      void fetch("/api/analitica/audiencia",{method:"POST",headers:{"Content-Type":"application/json"},keepalive:true,
        body:JSON.stringify({slug,tipo,token,fuente,consentimiento:true})}).catch(()=>{});
    } catch {/* La medición opcional no interrumpe la página. */}
  },[lista,preferencia,privado,slug,tipo,claveToken]);
  function seleccionar(valor:Exclude<Preferencia,null>) {
    try {
      localStorage.setItem(clave,valor);
      if(valor==="rechazar")localStorage.removeItem(claveToken);
    } catch {}
    setPreferencia(valor);setEditar(false);
  }
  if(!lista||privado)return null;
  const mostrar=!preferencia||editar;
  return <aside aria-label="Preferencias de estadísticas" className="relative z-[1] mx-auto my-3 w-full max-w-3xl px-3 text-xs leading-relaxed">
    {!mostrar?<button type="button" onClick={()=>setEditar(true)} className="mx-auto block rounded-lg border border-slate-600/25 bg-slate-950/85 px-3 py-2 text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2">Preferencias de estadísticas</button>:
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-600/30 bg-slate-950 p-4 text-slate-100">
        <div className="min-w-0 flex-1 basis-60"><p className="text-sm font-semibold">Estadísticas opcionales</p><p className="mt-1 text-slate-300">Si aceptas, ayudamos al creador a conocer el país aproximado, dispositivo y procedencia de las visitas, usando un identificador aleatorio diario. Puedes rechazar sin perder funciones. <a href="https://linkes.bio/privacidad" className="underline" target="_blank" rel="noopener noreferrer">Privacidad</a></p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={()=>seleccionar("rechazar")} className="min-h-10 rounded-lg border border-slate-400 bg-transparent px-4 py-2 font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2">Rechazar</button>
          <button type="button" onClick={()=>seleccionar("aceptar")} className="min-h-10 rounded-lg border border-slate-400 bg-transparent px-4 py-2 font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2">Aceptar</button>
        </div>
      </div>}
  </aside>;
}
