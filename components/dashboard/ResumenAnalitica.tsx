"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, BarChart3, CalendarDays, Download, Eye, LockKeyhole, MousePointerClick, Package, Percent, QrCode, RefreshCw, ShoppingBag, Tags } from "lucide-react";
import { clicsPor100, csvDiario, variacion, type DatosAnalitica, type Informe, type Metrica, type Tipo } from "@/lib/analitica/metricas";
import ui from "./ResumenAnalitica.module.css";
import AudienciaAnalitica from "./AudienciaAnalitica";

const nf = new Intl.NumberFormat("es", { maximumFractionDigits: 1 });
const fecha = (d: string) => new Intl.DateTimeFormat("es", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(d+"T00:00:00Z"));
const fmt = (n: number | null) => n === null ? "—" : nf.format(n);
const nombres: Record<Metrica,string> = {visitas:"Visitas",clics:"Clics en enlaces",productos:"Vistas de productos",categorias:"Vistas de categorías",qr:"Llegadas por QR",pedidos:"Pedidos creados",pagados:"Pedidos marcados pagados"};
const iconos = {visitas:Eye,clics:MousePointerClick,productos:Package,categorias:Tags,qr:QrCode,pedidos:ShoppingBag,pagados:ShoppingBag};
const metricasTienda: Metrica[] = ["visitas","productos","qr","categorias"];
const metricasPerfil: Metrica[] = ["visitas","clics"];

function Delta({ actual, anterior }: { actual: number | null; anterior: number | null }) {
  const v = actual === null || anterior === null ? null : variacion(actual,anterior);
  if(v === null) return <span className={ui.neutral}>{actual && anterior === 0 ? "Nueva actividad" : "Sin base comparable"}</span>;
  return <span className={v === 0 ? ui.neutral : v > 0 ? ui.positive : ui.negative}>
    {v > 0 ? <ArrowUpRight size={13}/> : v < 0 ? <ArrowDownRight size={13}/> : null}
    {v > 0 ? "+" : ""}{nf.format(v)}%
  </span>;
}

function Tarjeta({ nombre, valor, anterior, Icon, nota }: {nombre:string;valor:number|null;anterior:number|null;Icon:typeof Eye;nota?:string}) {
  return <article className={ui.kpi}>
    <div className={ui.kpiTop}><span>{nombre}</span><span className={ui.icon}><Icon size={19}/></span></div>
    <strong className={ui.valor}>{fmt(valor)}</strong>
    <div className={ui.kpiBottom}><Delta actual={valor} anterior={anterior}/><span>vs. período anterior</span></div>
    {nota && <small className={ui.muted}>{nota}</small>}
  </article>;
}

function Grafico({ informe, tipo, completo }: { informe:Informe;tipo:Tipo;completo:boolean }) {
  const id = useId();
  const [metrica,setMetrica] = useState<Metrica>("visitas");
  const opciones = tipo==="tienda" ? [...metricasTienda,"pedidos" as const] : metricasPerfil;
  const m = opciones.includes(metrica) ? metrica : "visitas";
  const longitud = informe.actual.length;
  const max = Math.max(1,...informe.actual.map(d=>d[m]),...informe.anterior.map(d=>d[m]));
  const puntos = [0,Math.floor((longitud-1)/3),Math.floor((longitud-1)*2/3),longitud-1];
  return <article className={ui.panel}>
    <div className={ui.panelHead}>
      <div><h3>Evolución de actividad</h3><p>Comparación con los {longitud} días anteriores</p></div>
      <label className={ui.selectLabel} htmlFor={id}><span className="sr-only">Métrica del gráfico</span><select id={id} value={m} onChange={e=>setMetrica(e.target.value as Metrica)}>{opciones.map(k=><option key={k} value={k}>{nombres[k]}</option>)}</select></label>
    </div>
    <div className={ui.chartTotal}><strong>{fmt(informe.totales[m])}</strong><Delta actual={informe.totales[m]} anterior={informe.comparacion[m]}/></div>
    <div className={ui.chartWrap}>
      <div className={ui.yAxis} aria-hidden="true">{[1,.75,.5,.25,0].map(x=><span key={x}>{fmt(Math.round(max*x))}</span>)}</div>
      <div className={ui.chartMain}>
        <div className={ui.plot} role="img" aria-label={nombres[m]+": "+fmt(informe.totales[m])+" en el período actual frente a "+fmt(informe.comparacion[m])+" en el anterior. Consulta los valores diarios en la tabla."}>
          {informe.actual.map((d,i)=><div key={d.fecha} className={ui.barPair} title={fecha(d.fecha)+": "+fmt(d[m])+" · anterior "+fecha(informe.anterior[i].fecha)+": "+fmt(informe.anterior[i][m])}>
            <span className={ui.barPrevious} style={{height:(informe.anterior[i][m]/max*100)+"%"}}/>
            <span className={ui.barCurrent} style={{height:(d[m]/max*100)+"%"}}/>
          </div>)}
        </div>
        <div className={ui.xAxis}>{puntos.map(i=><span key={i}>{fecha(informe.actual[i].fecha)}</span>)}</div>
      </div>
    </div>
    <div className={ui.legend}><span><i className={ui.dotCurrent}/>Período actual</span><span><i className={ui.dotPrevious}/>Período anterior</span></div>
    {informe.totales[m]===0 && <p className={ui.empty}>Sin actividad registrada para esta métrica en el período seleccionado.</p>}
    {!completo && <Link className={ui.textLink} href="/dashboard/estadistica">Ver detalle diario <ArrowUpRight size={15}/></Link>}
  </article>;
}

function RankingPanel({ informe, tipo, completo }: {informe:Informe;tipo:Tipo;completo:boolean}) {
  const [tab,setTab] = useState<"productos"|"categorias">("productos");
  const metrica = tipo === "tienda" ? tab : "clics";
  const lista = informe.ranking.filter(r=>r.tipo===metrica).slice(0,completo?30:5);
  const total = informe.totales[metrica];
  return <article className={ui.panel}>
    <div className={ui.panelHead}><div><h3>{tipo==="tienda"?"Contenido más visto":"Enlaces más visitados"}</h3><p>{tipo==="tienda"?"Actividad identificada por contenido":"Clics registrados en tus enlaces"}</p></div></div>
    {tipo==="tienda" && <div className={ui.tabs} aria-label="Tipo de contenido">{(["productos","categorias"] as const).map(k=><button key={k} type="button" aria-pressed={tab===k} onClick={()=>setTab(k)} className={tab===k?ui.tabActive:""}>{k==="productos"?"Productos":"Categorías"}</button>)}</div>}
    <div className={ui.ranking}>
      {lista.map(r=><div key={r.id} className={ui.rankItem}><div><span>{r.nombre}</span><strong>{fmt(r.total)}</strong></div><div className={ui.track}><i style={{width:(total?Math.min(100,r.total/total*100):0)+"%"}}/></div></div>)}
      {!lista.length && <p className={ui.empty}>{tipo==="tienda"?"Aún no hay vistas con detalle de contenido. Las nuevas visitas aparecerán aquí.":"Todavía no hay clics registrados."}</p>}
    </div>
    {tipo==="tienda" && informe.sinDetalle>0 && <p className={ui.muted}>{fmt(informe.sinDetalle)} vistas de productos o categorías sin identificación individual; están incluidas en los totales.</p>}
    {lista.length===30 && <p className={ui.muted}>Mostrando hasta 30 resultados.</p>}
  </article>;
}

function PedidosPanel({ informe }: {informe:Informe}) {
  return <article className={ui.panel}><div className={ui.panelHead}><div><h3>Rendimiento comercial</h3><p>Pedidos creados en este período, según su estado actual.</p></div><Link className={ui.textLink} href="/dashboard/pedidos">Administrar pedidos <ArrowUpRight size={15}/></Link></div>
    <div className={ui.comercio}>
      <div><span>Pedidos recibidos</span><strong>{fmt(informe.totales.pedidos)}</strong><Delta actual={informe.totales.pedidos} anterior={informe.comparacion.pedidos}/></div>
      <div><span>Marcados pagados</span><strong>{fmt(informe.totales.pagados)}</strong><Delta actual={informe.totales.pagados} anterior={informe.comparacion.pagados}/></div>
      <div><span>Cancelados</span><strong>{fmt(informe.cancelados)}</strong></div>
    </div>
    <div className={ui.importes}><span>Importe de pedidos marcados pagados (no cancelados)</span>
      {informe.importes.length ? informe.importes.map(({moneda,total})=><strong key={moneda}>{moneda} {new Intl.NumberFormat("es",{maximumFractionDigits:2}).format(total)}</strong>) : <strong>Sin importe registrado</strong>}
      <small>No es un saldo de Stripe; las monedas se presentan por separado.</small>
    </div>
  </article>;
}

function Tabla({ informe, tipo }: {informe:Informe;tipo:Tipo}) {
  const columnas = tipo==="tienda" ? [...metricasTienda, "pedidos" as const,"pagados" as const] : metricasPerfil;
  return <article className={ui.panel}><div className={ui.panelHead}><div><h3>Actividad diaria</h3><p>Desglose de los registros en UTC.</p></div></div><div className={ui.tableScroll} tabIndex={0} role="region" aria-label="Tabla de actividad diaria"><table><thead><tr><th scope="col">Fecha</th>{columnas.map(k=><th scope="col" key={k}>{nombres[k]}</th>)}</tr></thead><tbody>{[...informe.actual].reverse().map(d=><tr key={d.fecha}><th scope="row">{fecha(d.fecha)}</th>{columnas.map(k=><td key={k}>{fmt(d[k])}</td>)}</tr>)}</tbody><tfoot><tr><th scope="row">Total</th>{columnas.map(k=><td key={k}>{fmt(informe.totales[k])}</td>)}</tr></tfoot></table></div></article>;
}

export default function ResumenAnalitica({ completo = false }: { completo?: boolean }) {
  const [dias,setDias] = useState(30);
  const [recarga,setRecarga] = useState(0);
  const [datos,setDatos] = useState<DatosAnalitica|null>(null);
  const [error,setError] = useState("");
  const [cargando,setCargando] = useState(true);
  useEffect(()=>{
    const control = new AbortController();
    setCargando(true); setError(""); setDatos(null);
    void (async()=>{
      try {
        const r = await fetch("/api/analitica?dias="+dias,{cache:"no-store",signal:control.signal});
        const b = await r.json();
        if(!r.ok || !["listo","bloqueado"].includes(b.estado)) throw new Error(b.mensaje || "No se pudo cargar el informe.");
        if(!control.signal.aborted) setDatos(b);
      } catch(e) {
        if(!control.signal.aborted) setError(e instanceof Error ? e.message : "No se pudo cargar el informe.");
      } finally {
        if(!control.signal.aborted) setCargando(false);
      }
    })();
    return ()=>control.abort();
  },[dias,recarga]);
  const filtros = <div className={ui.actions}><div className={ui.tabs} aria-label="Período de estadísticas">{[7,30,90].map(n=><button type="button" key={n} aria-pressed={n===dias} className={n===dias?ui.tabActive:""} onClick={()=>setDias(n)}>{n} días</button>)}</div><button className={ui.action} type="button" aria-label="Actualizar estadísticas" title="Actualizar" onClick={()=>setRecarga(n=>n+1)}><RefreshCw size={17}/></button></div>;
  if(cargando) return <section className={ui.root} aria-busy="true"><div className={ui.header}><h2>Rendimiento</h2>{completo&&filtros}</div><div className={ui.kpis}>{[0,1,2,3].map(i=><div key={i} className={ui.skeleton}/>)}</div><p role="status" className={ui.muted}>Cargando estadísticas…</p></section>;
  if(error || !datos) return <section className={ui.root}><div className={ui.header}><h2>Rendimiento</h2>{completo&&filtros}</div><article className={ui.panel}><p role="alert">{error || "No se pudo cargar el informe."}</p><button className={ui.action} type="button" onClick={()=>setRecarga(n=>n+1)}><RefreshCw size={16}/> Reintentar</button></article></section>;
  if(datos.estado==="bloqueado") return completo ? <section className={ui.panel}><span className={ui.icon}><LockKeyhole size={22}/></span><h2>Estadísticas avanzadas</h2><p>Disponibles con un plan activo o una cortesía vigente.</p><Link className={ui.action} href={datos.tipo==="tienda"?"/suscripcion":"/suscripcion/perfil-plus"}>Ver planes <ArrowUpRight size={16}/></Link></section> : null;
  const {tipo,informe,nombre,acceso} = datos;
  const esTienda = tipo==="tienda";
  const {totales:t,comparacion:p}=informe;
  function descargar() {
    const url=URL.createObjectURL(new Blob([csvDiario(informe,tipo)],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a"); a.href=url; a.download="linkes-analitica-"+tipo+"-"+informe.actual[informe.actual.length-1].fecha+".csv"; document.body.append(a); a.click(); a.remove(); window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <section className={ui.root} aria-label="Analítica del sitio">
    <header className={ui.header}><div className={ui.heading}><div className={ui.eyebrow}><BarChart3 size={16}/> Analítica del sitio</div><h2>{completo?nombre: "Resumen de rendimiento"}</h2><p><CalendarDays size={15}/> {fecha(informe.actual[0].fecha)} – {fecha(informe.actual[informe.actual.length-1].fecha)} · UTC</p></div>
      <div className={ui.actions}>{completo? <>{filtros}<button type="button" className={ui.action} onClick={descargar}><Download size={17}/> Exportar CSV</button></> : <Link href="/dashboard/estadistica" className={ui.action}>Ver estadísticas <ArrowUpRight size={17}/></Link>}</div>
    </header>
    {completo&&<div className={ui.access}><span className={ui.statusDot}/>{acceso==="cortesia"?"Acceso por cortesía":esTienda?"Plan tienda activo":"Perfil Plus activo"} <span className={ui.muted}>· {esTienda?"Tienda online":"Página de perfil"}</span></div>}
    <div className={ui.kpis}>
      {(esTienda?metricasTienda:metricasPerfil).map(k=><Tarjeta key={k} nombre={nombres[k]} valor={t[k]} anterior={p[k]} Icon={iconos[k]} nota={k==="qr"?"Visitas con la marca QR":undefined}/>)}
      {!esTienda&&<><Tarjeta nombre="Enlaces con actividad" valor={informe.enlacesActivos} anterior={informe.enlacesAnteriores} Icon={BarChart3}/><Tarjeta nombre="Clics por 100 visitas" valor={clicsPor100(t.clics,t.visitas)} anterior={clicsPor100(p.clics,p.visitas)} Icon={Percent} nota="Puede superar 100 si hay varios clics por visita."/></>}
    </div>
    <div className={ui.charts}><Grafico informe={informe} tipo={tipo} completo={completo}/><RankingPanel informe={informe} tipo={tipo} completo={completo}/></div>
    {esTienda&&completo&&<PedidosPanel informe={informe}/>}
    {completo&&<AudienciaAnalitica dias={dias} recarga={recarga}/>}
    {completo&&<><div className={ui.insights}><article className={ui.kpi}><span>Días con visitas</span><strong>{informe.actual.filter(d=>d.visitas>0).length} / {dias}</strong></article><article className={ui.kpi}><span>Promedio de visitas / día</span><strong>{fmt(t.visitas/dias)}</strong></article><article className={ui.kpi}><span>Mejor día de visitas</span><strong>{t.visitas>0?fecha(informe.actual.reduce((a,b)=>b.visitas>a.visitas?b:a).fecha):"Sin actividad"}</strong></article></div><Tabla informe={informe} tipo={tipo}/></>}
    <p className={ui.footnote}>{informe.historico>0&&<>{fmt(informe.historico)} eventos anteriores al registro por sitio se atribuyen por cuenta desde la fecha de creación de esta tienda. </>}Las visitas son eventos registrados, no visitantes únicos. Hoy es un día parcial; la comparación se realiza con el período anterior de igual duración.</p>
  </section>;
}
