"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, LockKeyhole, Mail, Pause,Play, Send, ShieldCheck, RefreshCw, Ban } from "lucide-react";
export type Candidato={user_id:string;email:string;revision:"sin_pago_encontrado"|"excluir"|null;revisado_el:string|null};
export type Campana={id:string;borrador_id:string;estado:"preparada"|"activa"|"pausada"|"finalizada"|"cancelada";razon_pausa:string|null;creado_el:string;nombre:string;asunto:string;total:number;pendientes:number;aceptadas:number;entregadas:number;rebotes:number;quejas:number;incidencias:number;omitidas:number;bajas:number};
export type EstadoCampanas={webhook:string|null;intentos_24h:number;campanas:Campana[]};
export type OpcionBorrador={id:string;nombre:string;asunto:string;segmento:string};
const caja="rounded-xl border border-white/10 bg-[#151a17] p-4 sm:p-5";
const btn="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium hover:bg-white/5 disabled:opacity-40";
const verde="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1ed760] px-4 py-2.5 text-sm font-bold text-black hover:bg-[#36e879] disabled:opacity-40";
const fechas=(f:string)=>new Date(f).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",dateStyle:"short",timeStyle:"short"});
const nombres={preparada:"Preparada",activa:"Activa",pausada:"Pausada",finalizada:"Finalizada",cancelada:"Cancelada"};
export default function EnviosMarketing({estado,candidatos,borradores,habilitado,limite,secreto}:{estado:EstadoCampanas;candidatos:Candidato[];borradores:OpcionBorrador[];habilitado:boolean;limite:number;secreto:boolean}){
 const router=useRouter();
 const [ocupado,setOcupado]=useState(false);
 const [refrescando,startTransition]=useTransition();
 const [aviso,setAviso]=useState<{ok:boolean;texto:string}|null>(null);
 const [borrador,setBorrador]=useState(borradores[0]?.id||"");
 const [revisar,setRevisar]=useState<string|null>(null);
 const [confirmacion,setConfirmacion]=useState(false);
 const [filtro,setFiltro]=useState("");
 const ocupadoTotal=ocupado||refrescando;
 const vigentes=candidatos.filter(c=>c.revision==="sin_pago_encontrado"&&c.revisado_el&&Date.now()-new Date(c.revisado_el).getTime()<72*3600000);
 const pendientes=candidatos.filter(c=>c.email.toLowerCase().includes(filtro.trim().toLowerCase()));
 const listo=habilitado&&!!estado.webhook;
 async function accion(body:Record<string,unknown>,okText:string){
  if(ocupadoTotal)return;
  setOcupado(true);setAviso(null);
  try{
   const r=await fetch("/api/administracion/marketing/envios",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,confirmar:true})});
   const d=await r.json();
   if(!r.ok)throw new Error((d.error||"No se pudo completar la operación.")+(d.aceptadas? " Aceptadas en esta tanda: "+d.aceptadas+".":""));
   setAviso({ok:true,texto:body.accion==="enviar"?(d.aceptadas+" aceptadas por Resend en esta tanda."+(d.fin?" Cola finalizada.":" Revisa el historial antes de continuar.")):body.accion==="preparar"?("Campaña preparada: "+d.cantidad+" destinatarios revisados."):okText});
   setRevisar(null);setConfirmacion(false);
  }catch(e){setAviso({ok:false,texto:e instanceof Error?e.message:"No se pudo completar la operación."});}
  finally{setOcupado(false);startTransition(()=>router.refresh());}
 }
 return <main className="min-h-screen bg-[#090d0b] text-white antialiased"><div className="mx-auto max-w-6xl space-y-5 px-4 py-7 sm:px-7">
  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4"><Link href="/dashboard/administracion/marketing" className="inline-flex items-center gap-2 text-sm text-zinc-300 hover:text-white"><ArrowLeft size={17}/> Editor de marketing</Link><span className="inline-flex items-center gap-2 text-xs text-emerald-300"><LockKeyhole size={15}/> Solo administración</span></header>
  <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Envíos de campañas</h1><p className="mt-2 text-sm text-zinc-400">Lanzamiento manual, revisión de destinatarios e historial de entrega.</p></div><button className={btn} disabled={ocupadoTotal} onClick={()=>startTransition(()=>router.refresh())}><RefreshCw size={16}/> Actualizar</button></div>
  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
   {[["Con permiso y filtros",candidatos.length],["Stripe revisado (72 h)",vigentes.length],["Intentos / 24 h",estado.intentos_24h],["Campañas registradas",estado.campanas.length]].map(([k,v])=><div className={caja} key={k}><p className="text-sm text-zinc-400">{k}</p><p className="mt-2 text-3xl font-bold tabular-nums">{v}</p></div>)}
  </div>
  <section className={caja+" space-y-3"}>
   <h2 className="flex items-center gap-2 text-lg font-bold"><ShieldCheck size={20} className="text-emerald-300"/> Seguridad de envío</h2>
   <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-200">
    <span className="flex items-center gap-2">{secreto?<CheckCircle2 className="text-emerald-300" size={16}/>:<Clock3 className="text-amber-300" size={16}/>} Secreto de webhook {secreto?"configurado":"pendiente"}</span>
    <span className="flex items-center gap-2">{estado.webhook?<CheckCircle2 className="text-emerald-300" size={16}/>:<Clock3 className="text-amber-300" size={16}/>} Entrega de prueba (7 días) {estado.webhook?"confirmada":"pendiente"}</span>
    <span className="flex items-center gap-2"><LockKeyhole size={16} className={listo?"text-emerald-300":"text-amber-300"}/> Envíos reales {listo?"habilitados":"bloqueados"}</span>
   </div>
   <p className="text-sm text-zinc-400">Máximo {limite||"—"} intentos en 24 h desde este módulo y hasta 3 por tanda. La cuota de Resend también incluye otros envíos. Una incidencia detiene la campaña; no hay reintento automático.</p>
  </section>
  {aviso&&<p role={aviso.ok?"status":"alert"} className={caja+(aviso.ok?" text-emerald-300":" text-red-300")}>{aviso.texto}</p>}
  <section className={caja+" space-y-4"}>
   <div><h2 className="text-xl font-bold">Revisar historial comercial</h2><p className="mt-1 text-sm text-zinc-400">Solo aparecen cuentas verificadas, sin sitio actual, sin registro local de pagos o suscripciones y con permiso explícito. Busca cada cuenta en Stripe antes de registrar tu revisión. La ausencia de registro no prueba que nunca pagó.</p></div>
   {candidatos.length===0?<div className="rounded-lg bg-black/25 p-4 text-sm text-zinc-300"><b>No hay destinatarios con permiso</b><p className="mt-1 text-zinc-400">No se habilitará ninguna campaña para usuarios anteriores sin consentimiento. Los usuarios pueden decidir desde Preferencias de correo cuando entren en Linkes.bio.</p></div>:<>
   <input type="search" aria-label="Buscar candidato" placeholder="Buscar por correo" value={filtro} onChange={e=>setFiltro(e.target.value)} className="w-full rounded-lg border border-white/15 bg-[#0b100d] px-3 py-2.5"/>
   <div className="max-h-[480px] overflow-auto"><table className="w-full text-left text-sm"><thead className="sticky top-0 bg-[#151a17] text-xs text-zinc-400"><tr><th className="p-2">Correo / referencia</th><th className="p-2">Revisión</th><th className="p-2">Acción</th></tr></thead><tbody>
    {pendientes.map(c=><tr className="border-t border-white/10" key={c.user_id}><td className="break-all p-2"><p>{c.email}</p><p className="text-xs text-zinc-500">{c.user_id}</p></td><td className="p-2 text-xs text-zinc-300">{c.revision==="excluir"?"Excluido":vigentes.some(v=>v.user_id===c.user_id)?"Sin pago encontrado (revisado)":"Pendiente / caducada"}{c.revisado_el&&<p className="mt-1 text-zinc-500">{fechas(c.revisado_el)}</p>}</td><td className="p-2"><button disabled={ocupadoTotal} className={btn} onClick={()=>{setRevisar(c.user_id);setConfirmacion(false);}}>Revisar</button></td></tr>)}
   </tbody></table></div>
   {revisar&&<div className="space-y-3 rounded-lg border border-amber-400/30 p-4 text-sm"><p>Comprueba el historial de Stripe de <b className="break-all">{candidatos.find(c=>c.user_id===revisar)?.email}</b> y su identificador. Si no puedes verificar los datos, no apruebes el destinatario.</p><label className="flex items-start gap-2"><input type="checkbox" className="mt-1 accent-[#1ed760]" checked={confirmacion} onChange={e=>setConfirmacion(e.target.checked)}/> He revisado Stripe, el historial disponible y la identidad del usuario. No encontré un pago previo de la plataforma.</label><div className="flex flex-wrap gap-2"><button disabled={!confirmacion||ocupadoTotal} className={verde} onClick={()=>void accion({accion:"revisar",user_id:revisar,decision:"sin_pago_encontrado"},"Revisión registrada por 72 horas.")}>Registrar revisión</button><button className={btn} disabled={ocupadoTotal} onClick={()=>void accion({accion:"revisar",user_id:revisar,decision:"excluir"},"Destinatario excluido.")}>Excluir</button><button className={btn} onClick={()=>setRevisar(null)}>Cerrar</button></div></div>}
   </>}
  </section>
  <section className={caja+" space-y-3"}><h2 className="flex items-center gap-2 text-xl font-bold"><Mail size={20} className="text-emerald-300"/> Preparar campaña</h2><p className="text-sm text-zinc-400">Se congela el contenido y el segmento guardados. Solo se incorporan cuentas con revisión vigente. Antes debes haber enviado una prueba de la versión actual.</p>
   <label className="block text-sm">Borrador<select className="mt-2 w-full rounded-lg border border-white/15 bg-[#0b100d] px-3 py-2.5" value={borrador} onChange={e=>setBorrador(e.target.value)} disabled={ocupadoTotal}><option value="">Seleccionar borrador</option>{borradores.map(b=><option key={b.id} value={b.id}>{b.nombre} — {b.segmento==="sin_sitio"?"Sin sitio":"Sin sitio e inactivos 30 días"}</option>)}</select></label>
   <button className={verde} disabled={!borrador||!vigentes.length||ocupadoTotal||estado.campanas.some(c=>c.borrador_id===borrador)} onClick={()=>{if(window.confirm("¿Preparar una copia inmutable con usuarios revisados? Todavía no se enviará ningún correo."))void accion({accion:"preparar",id:borrador},"Campaña preparada.");}}>Preparar destinatarios</button>
   <p className="text-xs text-zinc-400">Preparar no realiza envíos. Para quien acaba de aceptar novedades, selecciona «Todos los usuarios sin sitio» en el editor si corresponde; la actividad reciente excluye el segmento de 30 días.</p>
  </section>
  <section className={caja+" space-y-4"}><h2 className="text-xl font-bold">Historial de campañas</h2>
   {!estado.campanas.length?<p className="text-sm text-zinc-400">Aún no has preparado ninguna campaña real.</p>:estado.campanas.map(c=><article className="space-y-4 border-t border-white/10 pt-4" key={c.id}>
    <div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-semibold">{c.nombre}</h3><p className="text-sm text-zinc-400">{c.asunto} · {fechas(c.creado_el)}</p></div><span className="rounded-md bg-white/5 px-3 py-1 text-sm">{nombres[c.estado]}</span></div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
     {[["Destinatarios",c.total],["Pendientes",c.pendientes],["Aceptadas",c.aceptadas],["Entregadas",c.entregadas],["Rebotes",c.rebotes],["Quejas",c.quejas],["Incidencias",c.incidencias],["Omitidas",c.omitidas],["Bajas",c.bajas]].map(([k,v])=><div className="rounded-lg bg-black/25 p-3" key={k}><p className="text-xs text-zinc-400">{k}</p><p className="mt-1 text-lg font-bold">{v}</p></div>)}
    </div>
    {c.razon_pausa&&<p role="status" className="text-sm text-amber-300">{c.razon_pausa}</p>}
    {!["finalizada","cancelada"].includes(c.estado)&&<div className="flex flex-wrap gap-2">
     {c.estado==="activa"?<><button className={verde} disabled={!listo||ocupadoTotal||c.incidencias>0||c.rebotes>0||c.quejas>0||(c.pendientes>0&&estado.intentos_24h>=limite)} onClick={()=>{if(window.confirm("Confirmar hasta 3 envíos reales a los destinatarios pendientes, previa revalidación de permiso y revisión."))void accion({accion:"enviar",id:c.id},"Tanda procesada.");}}><Send size={16}/> {c.pendientes?"Enviar hasta 3":"Cerrar cola"}</button><button className={btn} disabled={ocupadoTotal} onClick={()=>void accion({accion:"estado",id:c.id,estado:"pausada"},"Campaña pausada.")}><Pause size={16}/> Pausar</button></>:<button className={btn} disabled={!listo||ocupadoTotal||c.incidencias>0||c.rebotes>0||c.quejas>0} onClick={()=>{if(window.confirm("¿Activar campaña? El envío solo ocurrirá al seleccionar una tanda."))void accion({accion:"estado",id:c.id,estado:"activa"},"Campaña activa.")}}><Play size={16}/> Activar</button>}
     <button className={btn+" text-red-300"} disabled={ocupadoTotal} onClick={()=>{if(window.confirm("¿Cancelar definitivamente esta campaña? Los envíos ya aceptados no se pueden retirar."))void accion({accion:"estado",id:c.id,estado:"cancelada"},"Campaña cancelada.")}}><Ban size={16}/> Cancelar</button>
    </div>}
    {(c.incidencias>0||c.rebotes>0||c.quejas>0)&&<p className="text-xs text-amber-300">No relances este borrador. Revisa las incidencias directamente en Resend y conserva el historial.</p>}
   </article>)}
  </section>
 </div></main>;
}
