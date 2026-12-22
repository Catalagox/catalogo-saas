"use client";
import { elegirSitio, leerTipoActivo } from "@/lib/sitios/seleccion";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BarChart3, Eye, MousePointerClick, QrCode, Package, Tags, ArrowUpRight, Percent } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

type Fila = { dia: string; enlace_id: string; etiqueta: string; total: number };
const formato = new Intl.NumberFormat("es");
export default function ResumenAnalitica({ completo = false }: { completo?: boolean }) {
  const preferenciaVista = useRef<ReturnType<typeof leerTipoActivo> | undefined>(undefined);
  const [dias, setDias] = useState(30);
  const [estado, setEstado] = useState<"cargando"|"bloqueado"|"error"|"listo">("cargando");
  const [tienda, setTienda] = useState(false);
  const [filas, setFilas] = useState<Fila[]>([]);
  const [totales, setTotales] = useState<number[]>([]);
  useEffect(() => {
    let vigente = true;
    if (preferenciaVista.current === undefined) preferenciaVista.current = leerTipoActivo();
    setEstado("cargando");
    async function cargar() {
      const {data:{user},error: authError} = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Sesión no disponible");
      const {data:sitios,error} = await supabase.from("catalogos").select("id,tipo_sitio,pago_inicial_pendiente,subscription_status,plan_vence_el").eq("user_id",user.id);
      const c = elegirSitio(sitios, preferenciaVista.current);
      if(error || !c) throw error || new Error("Sin sitio");
      const esTienda = c.tipo_sitio === "tienda";
      if (!vigente) return;
      setTienda(esTienda);
      if(esTienda){
        const {data:g,error:eg} = await supabase.from("accesos_gratis").select("vence_el").eq("catalogo_id",c.id).maybeSingle();
        if(eg) throw eg;
        const activo = c.subscription_status === "active" || c.subscription_status === "trialing" || Boolean(g?.vence_el && Date.parse(g.vence_el)>Date.now()) || (!['past_due','canceled'].includes(c.subscription_status) && Boolean(c.plan_vence_el && Date.parse(c.plan_vence_el)>Date.now()));
        if(!activo){if(vigente)setEstado("bloqueado");return;}
        const resultados = await Promise.all(["menu_view","producto_view","qr_scan","categoria_view"].map(tipo=>supabase.from("estadisticas").select("*",{count:"exact",head:true}).eq("user_id",user.id).eq("tipo",tipo)));
        if(resultados.some(r=>r.error)) throw new Error("Estadísticas no disponibles");
        if(vigente)setTotales(resultados.map(r=>r.count ?? 0));
      }else{
        const {data:p,error:ep} = await supabase.from("perfil_plus_acceso").select("vence_el").eq("catalogo_id",c.id).maybeSingle();
        if(ep)throw ep;
        if(!p?.vence_el || Date.parse(p.vence_el)<=Date.now()){if(vigente)setEstado("bloqueado");return;}
        const inicio=new Date();inicio.setUTCDate(inicio.getUTCDate()-dias+1);
        const acumuladas:Fila[]=[];
        for(let offset=0;;offset+=500){
          const {data,error:e}=await supabase.from("perfil_plus_eventos").select("dia,enlace_id,etiqueta,total").eq("catalogo_id",c.id).gte("dia",inicio.toISOString().slice(0,10)).lte("dia",new Date().toISOString().slice(0,10)).order("dia").order("enlace_id").range(offset,offset+499);
          if(e)throw e;if(!vigente)return;
          acumuladas.push(...(data??[]));if(!data || data.length<500)break;
        }
        if(vigente)setFilas(acumuladas);
      }
      if(vigente)setEstado("listo");
    }
    void cargar().catch(()=>{if(vigente)setEstado("error");});
    return ()=>{vigente=false;};
  },[dias]);
  if(estado==="bloqueado")return completo?<p className="rounded-xl border border-[var(--border-card)] p-5">Estadísticas disponibles con un plan activo. <Link className="underline" href={tienda?"/suscripcion":"/suscripcion/perfil-plus"}>Ver planes</Link></p>:null;
  if(estado==="cargando")return <p role="status" className="py-6 text-sm text-[var(--text-secondary)]">Cargando rendimiento…</p>;
  if(estado==="error")return <p role="alert" className="py-4 text-sm text-[var(--text-secondary)]">No pudimos consultar las estadísticas. Intenta recargar la página.</p>;
  const visitas=filas.filter(f=>!f.enlace_id).reduce((s,f)=>s+Number(f.total),0);
  const clics=filas.filter(f=>f.enlace_id).reduce((s,f)=>s+Number(f.total),0);
  const enlaces=new Map<string,{nombre:string,total:number}>();
  for(const f of filas.filter(f=>f.enlace_id)){enlaces.set(f.enlace_id,{nombre:f.etiqueta||"Enlace",total:(enlaces.get(f.enlace_id)?.total??0)+Number(f.total)});}
  const ranking=[...enlaces.values()].sort((a,b)=>b.total-a.total);
  const serie=Array.from({length:dias},(_,i)=>{const d=new Date();d.setUTCDate(d.getUTCDate()-dias+1+i);const fecha=d.toISOString().slice(0,10);return {fecha,total:filas.filter(f=>f.dia===fecha&&!f.enlace_id).reduce((s,f)=>s+Number(f.total),0)};});
  const max=Math.max(1,...serie.map(d=>d.total));
  const cards=tienda?[{nombre:"Visitas a tienda",valor:totales[0],Icon:Eye},{nombre:"Vistas de productos",valor:totales[1],Icon:Package},{nombre:"Escaneos QR",valor:totales[2],Icon:QrCode},{nombre:"Vistas de categorías",valor:totales[3],Icon:Tags}]:[{nombre:"Visitas",valor:visitas,Icon:Eye},{nombre:"Clics en enlaces",valor:clics,Icon:MousePointerClick},{nombre:"Enlaces con actividad",valor:enlaces.size,Icon:BarChart3},{nombre:"Clics por 100 visitas",valor:visitas?Math.round(clics/visitas*1000)/10:0,Icon:Percent}];
  const diasActivos=serie.filter(d=>d.total>0).length;
  const pico=serie.reduce((a,b)=>b.total>a.total?b:a,serie[0]);
  const fechaCorta=(fecha:string)=>new Intl.DateTimeFormat("es",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(fecha+"T00:00:00Z"));
  return <section className="min-w-0 space-y-5 py-5" aria-label="Rendimiento">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold tracking-tight">Rendimiento de {tienda?"tu tienda":"tu página"}</h2><p className="text-sm text-[var(--text-secondary)]">{tienda?"Histórico registrado":`Últimos ${dias} días · UTC`}</p></div>{completo&&!tienda?<select aria-label="Período" value={dias} onChange={e=>setDias(Number(e.target.value))} className="rounded-lg border border-[var(--border-card)] bg-[var(--bg-card)] p-3">{[7,30,90].map(n=><option key={n} value={n}>{n} días</option>)}</select>:!completo?<Link href="/dashboard/estadistica" className="flex items-center gap-2 text-sm font-semibold">Ver estadísticas <ArrowUpRight size={16}/></Link>:null}</header>
    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">{cards.map(({nombre,valor,Icon})=><article key={nombre} className="min-w-0 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-3 sm:p-5"><span className="mb-4 inline-flex rounded-xl bg-emerald-500/10 p-3 text-[var(--dashboard-logo-color)]"><Icon size={21}/></span><p className="text-sm text-[var(--text-secondary)]">{nombre}</p><strong className="mt-1 block break-words text-2xl sm:text-3xl font-bold tabular-nums">{nombre==="Clics por 100 visitas"&&!visitas?"—":formato.format(valor??0)}</strong>{nombre==="Clics por 100 visitas"&&<p className="mt-2 text-xs text-[var(--text-secondary)]">Clics / visitas × 100</p>}</article>)}</div>
    {!tienda&&<div className="grid min-w-0 gap-4 xl:grid-cols-2"><article className="min-w-0 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5"><h3 className="font-bold">Actividad diaria</h3><p className="text-xs text-[var(--text-secondary)]">Visitas registradas por día</p><div className="mt-6 flex h-36 items-end gap-[2px]" role="img" aria-label={`Gráfico de ${visitas} visitas en ${dias} días`}>{serie.map(d=><div key={d.fecha} title={`${d.fecha}: ${d.total}`} className="min-w-0 flex-1 rounded-t bg-emerald-500" style={{height:`${d.total/max*100}%`}}/>)}</div><div className="mt-2 flex justify-between text-xs text-[var(--text-secondary)]"><span>{fechaCorta(serie[0].fecha)}</span><span>{fechaCorta(serie[serie.length-1].fecha)}</span></div>{!visitas&&<p className="mt-3 text-sm">Aún no hay visitas en este período.</p>}</article><article className="min-w-0 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5"><h3 className="font-bold">Enlaces más visitados</h3><div className="mt-4 space-y-4">{ranking.slice(0,completo?ranking.length:5).map((r,i)=><div key={i}><div className="flex justify-between gap-3 text-sm"><span className="break-all">{r.nombre}</span><strong>{formato.format(r.total)}</strong></div><div className="mt-2 h-2 rounded-full bg-[var(--bg-tertiary)]"><div className="h-full rounded-full bg-emerald-500" style={{width:`${r.total/Math.max(1,clics)*100}%`}}/></div></div>)}{!ranking.length&&<p className="text-sm text-[var(--text-secondary)]">Todavía no hay clics registrados.</p>}</div></article></div>}
    {completo&&!tienda&&<>
      <div className="grid gap-3 sm:grid-cols-3">{[{titulo:"Días con visitas",valor:`${diasActivos} de ${dias}`},{titulo:"Promedio diario",valor:formato.format(Math.round(visitas/dias*10)/10)},{titulo:"Día con más visitas",valor:pico.total?`${fechaCorta(pico.fecha)} · ${formato.format(pico.total)}`:"Sin actividad"}].map(m=><article key={m.titulo} className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5"><p className="text-sm text-[var(--text-secondary)]">{m.titulo}</p><strong className="mt-2 block text-xl">{m.valor}</strong></article>)}</div>
      <article className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-4 sm:p-6"><h3 className="text-lg font-bold">Detalle de enlaces</h3><p className="mb-4 text-sm text-[var(--text-secondary)]">Participación de cada enlace en los clics registrados.</p><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-[var(--border-card)] text-[var(--text-secondary)]"><th className="py-3 pr-3">Enlace</th><th className="py-3 pr-3 text-right">Clics</th><th className="py-3 text-right">Participación</th></tr></thead><tbody>{ranking.map((r,i)=><tr key={i} className="border-b border-[var(--border-card)]"><td className="break-all py-3 pr-3">{r.nombre}</td><td className="py-3 pr-3 text-right tabular-nums">{formato.format(r.total)}</td><td className="py-3 text-right tabular-nums">{formato.format(Math.round(r.total/Math.max(1,clics)*1000)/10)}%</td></tr>)}</tbody></table></div>{!ranking.length&&<p className="py-4 text-sm text-[var(--text-secondary)]">Sin clics en el período seleccionado.</p>}</article>
      <details className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-4 sm:p-6"><summary className="cursor-pointer font-semibold">Consultar actividad por fecha</summary><div className="mt-4 max-h-80 overflow-auto"><table className="w-full text-sm"><thead><tr className="text-[var(--text-secondary)]"><th className="py-2 text-left">Fecha (UTC)</th><th className="py-2 text-right">Visitas</th><th className="py-2 text-right">Clics</th></tr></thead><tbody>{[...serie].reverse().map(d=><tr key={d.fecha} className="border-t border-[var(--border-card)]"><td className="py-2">{fechaCorta(d.fecha)}</td><td className="text-right">{formato.format(d.total)}</td><td className="text-right">{formato.format(filas.filter(f=>f.dia===d.fecha&&f.enlace_id).reduce((s,f)=>s+Number(f.total),0))}</td></tr>)}</tbody></table></div></details>
    </>}
  </section>;
}
