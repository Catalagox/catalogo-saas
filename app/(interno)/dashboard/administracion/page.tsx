import AnalisisPanel from "@/components/AnalisisPanel";
import {hoyAR} from "@/lib/metricas-panel";
import Directorio from "@/components/Directorio";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { headers } from "next/headers";
import { Activity, ArrowLeft, LockKeyhole, RefreshCw, Mail } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = {title:"Administración · Linkes.bio",robots:{index:false,follow:false}};

type Resumen = Record<"total"|"sin"|"hoy"|"mes"|"semana"|"faltan"|"pendientes"|"sinIngreso"|"conIngreso"|"publicaron"|"grupos"|"alias"|"perfiles"|"publicados"|"plus"|"cortesias"|"tiendas"|"activas"|"productos",number> & {
 fecha:string; dias:{dia:string;altas:number;con_sitio:number}[];
 horas:{hora:string;cantidad:number}[];
 fuentes:{proveedor:string;altas:number;sin_sitio:number}[];
 lista:{referencia:string;fecha:string;proveedor:string;confirmado:boolean;ingreso:boolean}[];
};
const hora=(fecha:string)=>new Date(fecha).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",dateStyle:"short",timeStyle:"short"});
const caja="rounded-2xl border border-white/10 bg-[#151918] p-5 sm:p-6";
function Tarjetas({items}:{items:[string,number|string][]}){
 return <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">{items.map(([k,v])=>
 <div key={k} className={caja}><dt className="text-sm text-zinc-300">{k}</dt><dd className="mt-2 text-3xl font-bold tracking-tight">{v}</dd></div>)}</dl>
}
export default async function Administracion(){
 const host=(await headers()).get("host")?.split(":")[0];
 const owner=process.env.LINKES_ADMIN_USER_ID?.trim();
 if(!owner || !["linkes.bio","localhost","127.0.0.1"].includes(host||"")) notFound();
 const {data:{user},error}=await (await createClient()).auth.getUser();
 if(error || !user || user.id!==owner) notFound();
 let r:Resumen | null=null;
 try{
   const res=await createAdminClient().rpc("linkes_resumen_v1");
   if(!res.error) r=res.data as Resumen;
 }catch{ console.error("Resumen administrativo no disponible"); }
 if(!r) return <main className="min-h-screen bg-black p-10 text-white">No se pudo cargar el resumen. Revisá la instalación de 01-panel.sql y la configuración de Supabase.</main>;
 const max=Math.max(1,...r.dias.map(d=>d.altas));
 const con=r.semana-r.faltan;
 return <main className="min-h-screen bg-[#090d0c] text-white antialiased">
 <div className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-8">
 <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
 <a href="/dashboard" className="flex items-center gap-2 font-bold"><ArrowLeft size={18}/> Linkes.bio</a>
 <span className="flex items-center gap-2 text-xs text-emerald-300"><LockKeyhole size={14}/> Administración privada</span></header>
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Crecimiento</h1>
 <p className="mt-2 text-sm text-zinc-400">Actualizado el {hora(r.fecha)} · Argentina</p></div>
 <div className="flex flex-wrap gap-2"><a href="/dashboard/administracion/marketing" className="flex items-center gap-2 rounded-full border border-emerald-400/40 px-4 py-2 text-sm font-bold text-emerald-300"><Mail size={16}/> Marketing</a><a href="/dashboard/administracion" className="flex items-center gap-2 rounded-full bg-[#43e68a] px-4 py-2 text-sm font-bold text-black"><RefreshCw size={15}/> Actualizar</a></div></div>
 <Directorio>
 <AnalisisPanel hoy={hoyAR()}/>
 <details className="space-y-5 pt-2"><summary className="cursor-pointer text-lg font-bold text-emerald-300">Resumen histórico y patrones de registro</summary>
 <Tarjetas items={[["Cuentas",r.total],["Últimas 24 h",r.hoy],["Últimos 7 días",r.semana],["Últimos 30 días",r.mes]]}/>
 <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
 <section className={caja}><h2 className="flex items-center gap-2 text-lg font-bold"><Activity className="text-emerald-400"/> Altas por día</h2>
 <p className="my-2 text-xs text-zinc-300">14 días · <span className="text-emerald-300">Con sitio hoy</span> / Sin sitio hoy</p>
 <div className="flex h-52 items-end gap-1 border-b border-white/10 sm:gap-2">{r.dias.map(d=>
 <div key={d.dia} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center text-[10px] sm:text-xs" title={d.dia+" · "+d.con_sitio+" con sitio"}>
 <span>{d.altas}</span><div style={{height:78*d.altas/max+"%"}} className="relative mt-1 overflow-hidden rounded-t bg-zinc-500"><div className="absolute inset-x-0 bottom-0 bg-emerald-400" style={{height:100*d.con_sitio/(d.altas||1)+"%"}}/></div><span className="py-1 text-zinc-300">{d.dia.slice(-2)}</span></div>)}</div>
 <p className="mt-4 text-sm text-zinc-300">Del total histórico, {r.sin} cuentas hoy no tienen sitio. Incluye posibles eliminaciones.</p></section>
 <section className={caja}><h2 className="font-bold">Altas de los últimos 7 días</h2>
 <p className="mt-3 text-4xl font-bold text-emerald-300">{r.semana?(100*con/r.semana).toLocaleString("es-AR",{maximumFractionDigits:1})+" %":"—"}</p>
 <p className="mb-4 text-sm text-zinc-300">{con} de {r.semana} tienen sitio · {r.publicaron} con perfil publicado</p>
 <h3 className="mb-2 font-semibold">Sin sitio actual · {r.faltan}</h3>
 {Object.entries({"Correo sin confirmar":r.pendientes,"Confirmado sin ingreso registrado":r.sinIngreso,"Confirmado con ingreso":r.conIngreso}).map(([k,v])=><p key={k} className="flex justify-between gap-2 border-t border-white/10 py-2 text-sm text-zinc-300">{k}<b>{v}</b></p>)}</section></div>
 <section className={caja}><h2 className="text-xl font-bold">Patrones de registro · 7 días</h2>
 <div className="mt-4 grid gap-6 text-sm text-zinc-300 sm:grid-cols-3">
 <div><h3 className="mb-2 font-semibold text-white">Método de acceso</h3>{r.fuentes.map(f=><p key={f.proveedor}>{f.proveedor} · {f.altas} altas, {f.sin_sitio} sin sitio</p>)}</div>
 <div><h3 className="mb-2 font-semibold text-white">Horas con más altas sin sitio</h3>{r.horas.map(h=><p key={h.hora}>{h.hora.slice(5,10).split("-").reverse().join("/")} · {h.hora.slice(11,16)} · {h.cantidad} cuentas</p>)}</div>
 <div><h3 className="mb-2 font-semibold text-white">Posibles alias de Gmail</h3>{r.alias} cuentas sin sitio en {r.grupos} grupos. Se comparan puntos y sufijos + del buzón. Una coincidencia no identifica a una persona.</div></div>
 <details className="mt-5 border-t border-white/10 pt-4"><summary className="cursor-pointer text-emerald-300">Ver altas sin sitio · {r.lista.length} más recientes</summary>
 <div className="max-h-80 overflow-auto"><table className="mt-3 w-full whitespace-nowrap text-left text-sm"><thead><tr>{["Ref. parcial","Alta","Método","Confirmó","Ingresó"].map(t=><th key={t} className="py-2 pr-5">{t}</th>)}</tr></thead><tbody>{r.lista.map((u,i)=><tr key={i} className="border-t border-white/10 text-zinc-300">{[u.referencia,hora(u.fecha),u.proveedor,u.confirmado?"Sí":"No",u.ingreso?"Sí":"No"].map((v,j)=><td key={j} className="py-2 pr-5">{v}</td>)}</tr>)}</tbody></table></div></details></section>
 <h2 className="text-xl font-bold">Sitios y planes actuales</h2>
 <Tarjetas items={[["Perfiles publicados",r.publicados+" / "+r.perfiles],["Plus con Stripe vigente",r.plus],["Cortesías vigentes",r.cortesias],["Tiendas activas",r.activas+" / "+r.tiendas]]}/>
 <p className="pb-6 text-sm text-zinc-400">{r.productos} productos · Las cortesías y los accesos Plus pueden coincidir. Los estados de suscripción no acreditan cobros.</p>
 </details></Directorio>
 </div></main>
}
