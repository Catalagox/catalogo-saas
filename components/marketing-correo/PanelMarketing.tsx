"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Mail, Plus, Users, UserRoundCheck, Send, Monitor, Smartphone, LockKeyhole, RefreshCw, FileText } from "lucide-react";
import { correoHtml } from "@/lib/marketing/plantilla";
import { INICIAL, limites, REMITENTE, RESPONDER_A, validarContenido, type Borrador, type Contenido, type Resumen, type Prueba } from "@/lib/marketing/modelo";
import { useRouter } from "next/navigation";

const caja = "rounded-xl border border-white/10 bg-[#151a17] p-4 sm:p-5";
const input = "w-full rounded-lg border border-white/15 bg-[#0b100d] px-3 py-2.5 text-sm text-white outline-none focus:border-[#1ed760]";
const secundario = "inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium hover:bg-white/5 disabled:opacity-50";
const principal = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#1ed760] px-4 py-2.5 text-sm font-bold text-black hover:bg-[#36e879] disabled:opacity-50";
const fmt = (n:number)=>n.toLocaleString("es-AR");
const estados = {reservada:"Pendiente de revisar",aceptada:"Aceptada por Resend",rechazada:"Rechazada",incierta:"Resultado incierto"};
const fecha = (v:string)=>new Date(v).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",dateStyle:"short",timeStyle:"short"});

export default function PanelMarketing({resumen,borradores,pruebas,destinoPrueba}:{resumen:Resumen;borradores:Borrador[];pruebas:Prueba[];destinoPrueba:string|null}) {
  const router=useRouter();
  const [lista,setLista]=useState(borradores);
  const [id,setId]=useState<string|null>(borradores[0]?.id||null);
  const [contenido,setContenido]=useState<Contenido>(borradores[0]||INICIAL);
  const [sucio,setSucio]=useState(!borradores.length);
  const [ocupado,setOcupado]=useState(false);
  const [aviso,setAviso]=useState<{tipo:"ok"|"error";texto:string}|null>(null);
  const [movil,setMovil]=useState(false);
  const [confirmar,setConfirmar]=useState(false);
  const inactivos=contenido.segmento==="sin_sitio_inactivos";
  const posibles=inactivos?resumen.inactivos:resumen.candidatos;
  const permisos=inactivos?resumen.inactivos_con_permiso:resumen.candidatos_con_permiso;
  const valido=!!validarContenido(contenido);
  function modificar<K extends keyof Contenido>(k:K,v:Contenido[K]) {
    setContenido(c=>({...c,[k]:v}));setSucio(true);setConfirmar(false);setAviso(null);
  }
  function seleccionar(b:Borrador|null) {
    if (sucio && !window.confirm("¿Descartar los cambios sin guardar?")) return;
    setId(b?.id||null);setContenido(b||{...INICIAL});setSucio(!b);setConfirmar(false);setAviso(null);
  }
  async function accion(tipo:"guardar"|"prueba") {
    setOcupado(true);setAviso(null);
    try {
      const r=await fetch("/api/administracion/marketing",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(tipo==="guardar"?{accion:tipo,id,contenido}:{accion:tipo,id,confirmar:true})});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"No se pudo completar la operación.");
      if(tipo==="guardar"){
        const b=d.borrador as Borrador;
        setId(b.id);setContenido(b);setLista(l=>[b,...l.filter(x=>x.id!==b.id)]);setSucio(false);
      }
      setAviso({tipo:"ok",texto:tipo==="guardar"?"Borrador guardado.":d.mensaje});
    }catch(e){setAviso({tipo:"error",texto:e instanceof Error?e.message:"No se pudo completar la operación."});}
    finally{setOcupado(false);setConfirmar(false);router.refresh();}
  }
  function submit(e:FormEvent){e.preventDefault();if(valido&&!ocupado)void accion("guardar");}
  return <main className="min-h-screen bg-[#090d0b] text-white antialiased">
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-7 lg:py-9">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <Link href="/dashboard/administracion" className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-300 hover:text-white"><ArrowLeft size={17}/> Administración</Link>
        <span className="flex items-center gap-2 text-xs text-emerald-300"><LockKeyhole size={15}/> Solo administración</span>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Campañas de correo</h1><p className="mt-2 text-sm text-zinc-400">Marketing · Linkes.bio</p></div>
        <div className="flex flex-wrap gap-2"><Link href="/dashboard/administracion/marketing/envios" className={secundario}><Send size={15}/> Envíos y campañas</Link><button className={secundario} onClick={()=>router.refresh()} disabled={ocupado}><RefreshCw size={15}/> Actualizar</button><button className={principal} onClick={()=>seleccionar(null)} disabled={ocupado}><Plus size={17}/> Nueva campaña</button></div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {t:"Usuarios registrados",v:resumen.total,I:Users},
          {t:"Sin sitio actual",v:resumen.sin_sitio,I:FileText},
          {t:"Permisos publicitarios",v:resumen.permisos,I:UserRoundCheck},
          {t:"Candidatos con permiso",v:resumen.candidatos_con_permiso,I:Mail},
        ].map(({t,v,I})=><article key={t} className={caja}><div className="flex items-start justify-between gap-2 text-sm text-zinc-400"><span>{t}</span><I size={18} className="shrink-0 text-[#1ed760]"/></div><div className="mt-3 text-3xl font-bold tabular-nums">{fmt(v)}</div></article>)}
      </div>
      <section className="flex items-start gap-3 rounded-xl border border-amber-400/25 bg-amber-400/5 p-4 text-sm">
        <LockKeyhole className="mt-0.5 shrink-0 text-amber-300" size={19}/><div><p className="font-semibold text-amber-200">Editor y pruebas · lanzamiento en sección Envíos</p><p className="mt-1 text-zinc-300">Los segmentos son preliminares: el historial antiguo de Stripe todavía requiere revisión. Desde este editor solo puedes enviar pruebas al buzón del administrador. El lanzamiento real requiere consentimiento, revisión individual y configuración de seguridad.</p></div>
      </section>
      <div className="grid gap-5 xl:grid-cols-[minmax(310px,0.95fr)_minmax(0,1.15fr)]">
        <form className={caja+" space-y-4"} onSubmit={submit}>
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">Editor de campaña</h2><span className="text-xs text-zinc-400">{sucio?"Cambios sin guardar":"Guardado"}</span></div>
          <label className="block space-y-1.5 text-sm font-medium"><span>Borradores</span><select className={input} value={id||""} disabled={ocupado} onChange={e=>seleccionar(lista.find(b=>b.id===e.target.value)||null)}>
            <option value="">Nuevo borrador</option>{lista.map(b=><option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select></label>
          <fieldset disabled={ocupado} className="space-y-4">
            {(["nombre","asunto","titular"] as const).map(k=><label key={k} className="block space-y-1.5 text-sm font-medium"><span>{{nombre:"Nombre interno",asunto:"Asunto del correo",titular:"Título principal"}[k]}</span><input required maxLength={limites[k]} className={input} value={contenido[k]} onChange={e=>modificar(k,e.target.value)}/></label>)}
            <label className="block space-y-1.5 text-sm font-medium"><span>Mensaje</span><textarea required rows={8} maxLength={limites.mensaje} value={contenido.mensaje} onChange={e=>modificar("mensaje",e.target.value)} className={input+" resize-y"}/><span className="block text-right text-xs font-normal text-zinc-400">{contenido.mensaje.length}/{limites.mensaje}</span></label>
            <label className="block space-y-1.5 text-sm font-medium"><span>Texto del botón</span><input required maxLength={limites.boton} className={input} value={contenido.boton} onChange={e=>modificar("boton",e.target.value)}/><span className="block break-all text-xs font-normal text-zinc-400">Destino: linkes.bio/auth (cuenta existente)</span></label>
            <div className="space-y-2 border-t border-white/10 pt-4"><label className="block space-y-1.5 text-sm font-medium"><span>Segmento para la futura campaña</span><select className={input} value={contenido.segmento} onChange={e=>modificar("segmento",e.target.value as Contenido["segmento"])}><option value="sin_sitio_inactivos">Sin sitio · sin actividad reciente (30 días)</option><option value="sin_sitio">Todos los usuarios sin sitio</option></select></label>
              <div className="grid grid-cols-2 gap-3"><div className="rounded-lg bg-black/25 p-3"><p className="text-xs text-zinc-400">Candidatos preliminares</p><p className="mt-1 text-xl font-bold">{fmt(posibles)}</p></div><div className="rounded-lg bg-black/25 p-3"><p className="text-xs text-zinc-400">Con permiso explícito</p><p className="mt-1 text-xl font-bold text-emerald-300">{fmt(permisos)}</p></div></div>
            </div>
          </fieldset>
          <button type="submit" className={principal+" w-full"} disabled={ocupado||!valido||!sucio}>{ocupado?"Procesando…":"Guardar borrador"}</button>
          {aviso&&<p role={aviso.tipo==="error"?"alert":"status"} className={aviso.tipo==="error"?"text-sm text-red-300":"text-sm text-emerald-300"}>{aviso.texto}</p>}
        </form>
        <div className={caja+" min-w-0 space-y-4"}>
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">Vista previa</h2><div className="flex gap-1"><button type="button" className={secundario+(movil?"":" bg-white/10")} onClick={()=>setMovil(false)} aria-pressed={!movil} aria-label="Vista de escritorio"><Monitor size={17}/></button><button type="button" className={secundario+(movil?" bg-white/10":"")} onClick={()=>setMovil(true)} aria-pressed={movil} aria-label="Vista móvil"><Smartphone size={17}/></button></div></div>
          <div className="rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-zinc-400"><p className="break-all"><b>De:</b> {REMITENTE}</p><p className="mt-1 break-words"><b>Asunto:</b> {contenido.asunto}</p></div>
          <div className="overflow-hidden rounded-lg bg-[#e8eee9]">
            <iframe title="Vista previa del correo" sandbox="" srcDoc={correoHtml(contenido,true)} style={{width:"100%",maxWidth:movil?390:680,height:850,display:"block",margin:"0 auto",border:0}}/>
          </div>
          <p className="text-xs text-zinc-400">La apariencia puede variar en cada cliente de correo.</p>
        </div>
      </div>
      <section className={caja+" space-y-3"}>
        <h2 className="flex items-center gap-2 text-xl font-bold"><Send size={20} className="text-[#1ed760]"/> Enviar prueba individual</h2>
        <p className="text-sm text-zinc-300">Remitente: <span className="text-white break-all">{REMITENTE}</span>. Las respuestas llegarán a {RESPONDER_A}.</p>
        {!destinoPrueba ? <p className="rounded-lg bg-black/25 p-3 text-sm text-amber-300">Pendiente de configuración: clave de Resend de marketing y buzón de prueba en Vercel.</p>:
          <><p className="break-all text-sm text-zinc-300">Destinatario autorizado de prueba: <b className="text-white">{destinoPrueba}</b></p>
            <label className="flex items-start gap-2 text-sm text-zinc-300"><input type="checkbox" checked={confirmar} disabled={sucio||ocupado||!id} onChange={e=>setConfirmar(e.target.checked)} className="mt-1 accent-[#1ed760]"/> Confirmo el envío de un mensaje de prueba a ese buzón.</label>
            <button type="button" className={principal} disabled={ocupado||sucio||!id||!confirmar} onClick={()=>void accion("prueba")}><Send size={16}/> Enviar prueba</button>
            {sucio&&<p className="text-xs text-zinc-400">Guarda el borrador antes de enviar la prueba.</p>}</>}
        {aviso&&<p role={aviso.tipo==="error"?"alert":"status"} className={aviso.tipo==="error"?"text-sm text-red-300":"text-sm text-emerald-300"}>{aviso.texto}</p>}
        <p className="text-xs text-zinc-400">Hasta 5 intentos cada 24 h. Una aceptación de Resend no garantiza entrega en bandeja de entrada.</p>
      </section>
      <section className={caja}>
        <h2 className="mb-4 text-xl font-bold">Historial de pruebas</h2>
        {pruebas.length===0?<p className="text-sm text-zinc-400">Todavía no se realizaron envíos de prueba.</p>:
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-zinc-400"><tr><th className="py-2 pr-4">Fecha</th><th className="py-2 pr-4">Asunto</th><th className="py-2">Resultado</th></tr></thead><tbody>{pruebas.map(p=><tr className="border-t border-white/10" key={p.id}><td className="whitespace-nowrap py-3 pr-4 text-zinc-300">{fecha(p.creado_el)}</td><td className="py-3 pr-4">{p.asunto}</td><td className={"whitespace-nowrap py-3 "+(p.estado==="aceptada"?"text-emerald-300":"text-amber-300")}>{estados[p.estado]}</td></tr>)}</tbody></table></div>}
      </section>
    </div>
  </main>;
}
