"use client";
import {useEffect,useState} from "react";
type Fila={id:string;nombre:string;email:string;proveedor:string;alta:string;ingreso:string|null;confirmado:boolean;sitios:string|null;seccion:string|null;momento:string|null;activo:boolean};
type Lista={total:number;filas:Fila[]};
const fecha=(s:string|null)=>s?new Date(s).toLocaleString("es-AR",{dateStyle:"short",timeStyle:"short",timeZone:"America/Argentina/Buenos_Aires"}):"Sin registro";
const boton="rounded-full px-4 py-2 text-sm font-semibold border border-white/20 disabled:opacity-40 hover:border-emerald-400";
export default function Directorio({children}:{children?:React.ReactNode}){
 const [filtro,F]=useState("");
 const [pagina,P]=useState(0);
 const [q,Q]=useState("");
 const [lista,L]=useState<Lista|null>(null);
 const [error,E]=useState(false);
 const [rev,R]=useState(0);
 useEffect(()=>{
   L(null);E(false);
   if(!filtro)return;
   const control=new AbortController();
   let ocupado=false;
   async function cargar(){
     if(ocupado||document.hidden)return;
     ocupado=true;
     try{
       const r=await fetch("/api/administracion",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({q,pagina,filtro}),signal:control.signal});
       if(!r.ok)throw Error();
       const datos=await r.json();
       if(!control.signal.aborted){L(datos);E(false)}
     }catch{if(!control.signal.aborted){L(null);E(true)}}finally{ocupado=false}
   }
   void cargar();
   const timer=filtro==="vivo"?setInterval(cargar,30000):undefined;
   document.addEventListener("visibilitychange",cargar);
   return ()=>{control.abort();clearInterval(timer);document.removeEventListener("visibilitychange",cargar)};
 },[filtro,q,pagina,rev]);
 return <section className="space-y-4">
 <nav aria-label="Vistas de administración" className="flex flex-wrap gap-2">{[["","Resumen"],["todos","Usuarios"],["vivo","En vivo"],["pendientes","Sin confirmar"],["sin","Sin sitio"],["pausa","Proceso en pausa"]].map(([k,v])=>
 <button key={k} aria-pressed={k===filtro} className={boton+(k===filtro?" bg-emerald-400 text-black":"")} onClick={()=>{F(k);P(0);Q("");L(null)}}>{v}</button>)}</nav>
 {!filtro&&children}
 {filtro&&<div className="space-y-4 rounded-2xl border border-white/10 bg-[#151918] p-4 sm:p-6">
 <form key={filtro} className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();Q(String(new FormData(e.currentTarget).get("q")||""));P(0);R(n=>n+1)}}>
 <input name="q" type="search" maxLength={120} aria-label="Buscar cuentas" placeholder="Correo, nombre, sitio o país (AR, MX…)" className="min-w-0 grow rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm"/>
 <button className={boton}>Buscar</button></form>
 <p className="text-sm text-zinc-300">País configurado en el sitio · Horas de Argentina · Actividad opcional de las últimas 24 h.
 {filtro==="vivo"?" Señal en los últimos 2 minutos. Actualización cada 30 segundos.":filtro==="pausa"?" Sin perfil publicado y sin señal reciente tras inicio guiado, plantillas o editor. Puede volver a continuar.":""}</p>
 {error?<p role="alert">No se pudo consultar el directorio. Revisa la sesión y la migración SQL.</p>:!lista?<p>Consultando…</p>:<>
 <div className="flex flex-wrap items-center gap-3"><strong className="mr-auto text-emerald-300">{lista.total} cuentas · Página {pagina+1}</strong>
 <button className={boton} disabled={!pagina} onClick={()=>P(pagina-1)}>Anterior</button>
 <button className={boton} disabled={(pagina+1)*25>=lista.total} onClick={()=>P(pagina+1)}>Siguiente</button></div>
 {lista.filas.map(u=><article key={u.id} className="grid gap-3 border-t border-white/10 py-4 text-sm text-zinc-300 md:grid-cols-3">
 <div className="break-words"><strong className="block text-base text-white">{u.nombre||"Sin nombre"}</strong>{u.email}<p>{u.proveedor} · {u.confirmado?"Confirmado":"Pendiente"}</p></div>
 <div className="break-words"><p className="text-white">{u.sitios||"Sin sitio"}</p>Alta · {fecha(u.alta)}<br/>Último ingreso · {fecha(u.ingreso)}</div>
 <div>{u.momento?<><b className={u.activo?"text-emerald-300":"text-white"}>{u.activo?"● Activo":"Última sección"} · {u.seccion}</b><p>{fecha(u.momento)}</p></>:"Sin actividad compartida"}</div>
 </article>)}</>}
 </div>}</section>
}
