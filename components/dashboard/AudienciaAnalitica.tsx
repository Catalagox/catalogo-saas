"use client";
import { useEffect,useState } from "react";
import { Clock3, Compass, Globe2, MonitorSmartphone, QrCode, UsersRound } from "lucide-react";
import { nombreDispositivo,nombreFuente,nombrePais,type Audiencia,type Dimension,type Dispositivo,type Fuente } from "@/lib/analitica/audiencia";
import ui from "./ResumenAnalitica.module.css";
import estilos from "./AudienciaAnalitica.module.css";
const nf=new Intl.NumberFormat("es",{maximumFractionDigits:1});
const formato=(n:number)=>nf.format(n);
const fecha=(d:string)=>new Intl.DateTimeFormat("es",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(d+"T00:00:00Z"));

function Distribucion({titulo,subtitulo,Icon,filas,total,nombre}:{titulo:string;subtitulo:string;Icon:typeof Globe2;filas:Dimension[];total:number;nombre:(v:string)=>string}) {
  return <article className={ui.panel}>
    <div className={ui.panelHead}><div><h3>{titulo}</h3><p>{subtitulo}</p></div><span className={ui.icon}><Icon size={19}/></span></div>
    <div className={estilos.distribucion}>
      {filas.slice(0,12).map(d=>{
        const pct=total?Number(d.total)/total*100:0;
        return <div className={estilos.fila} key={d.clave}>
          <div className={estilos.filaTitulo}><span>{nombre(d.clave)}</span><strong>{formato(d.total)}</strong><span className={ui.muted}>{formato(pct)}%</span></div>
          <div className={ui.track}><i style={{width:Math.min(100,pct)+"%"}}/></div>
        </div>;
      })}
      {!filas.length&&<p className={ui.empty}>Aún no hay datos para esta dimensión.</p>}
    </div>
    {filas.length>12&&<p className={ui.muted}>Primeros 12 resultados; los porcentajes usan todas las muestras.</p>}
  </article>;
}

export default function AudienciaAnalitica({dias,recarga}:{dias:number;recarga:number}) {
  const [data,setData]=useState<Audiencia|null>(null);
  const [error,setError]=useState("");
  const [cargando,setCargando]=useState(true);
  useEffect(()=>{
    const ctrl=new AbortController();
    setCargando(true);setData(null);setError("");
    void (async()=>{
      try {
        const r=await fetch("/api/analitica/audiencia?dias="+dias,{cache:"no-store",signal:ctrl.signal});
        const b=await r.json();
        if(!r.ok)throw new Error(b.mensaje||"No se pudo cargar la audiencia.");
        if(!ctrl.signal.aborted)setData(b);
      } catch(e) {if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No se pudo cargar la audiencia.");}
      finally {if(!ctrl.signal.aborted)setCargando(false);}
    })();
    return ()=>ctrl.abort();
  },[dias,recarga]);
  return <section className={estilos.raiz} aria-label="Analítica de audiencia">
    <div className={ui.header}><div className={ui.heading}><div className={ui.eyebrow}><Globe2 size={17}/> Inteligencia de audiencia</div><h2>Conoce a tu audiencia</h2><p>Actividad medida con consentimiento · últimos {dias} días</p></div>
      {data?.desde&&<span className={estilos.badge}>Medición desde {fecha(data.desde)}</span>}
    </div>
    {cargando?<p className={ui.muted} role="status">Cargando audiencia…</p>:error||!data?<p role="alert" className={ui.empty}>{error||"Sin datos disponibles."}</p>:<>
      <div className={estilos.tarjetas}>
        {[
          {titulo:"Visitas de audiencia",valor:data.visitas,Icon:Globe2,nota:"Muestras aceptadas, no todas las visitas."},
          {titulo:"Navegadores estimados",valor:data.navegadores,Icon:UsersRound,nota:"Suma de navegadores distintos de cada día."},
          {titulo:"Llegadas por QR",valor:data.qr,Icon:QrCode,nota:"Muestras con etiqueta QR."}
        ].map(({titulo,valor,Icon,nota})=><article className={ui.kpi} key={titulo}><div className={ui.kpiTop}><span>{titulo}</span><span className={ui.icon}><Icon size={19}/></span></div><strong className={ui.valor}>{formato(valor)}</strong><small className={ui.muted}>{nota}</small></article>)}
      </div>
      {!data.visitas?<article className={ui.panel}><h3>Todavía no hay suficiente actividad de audiencia</h3><p className={ui.muted}>Los datos comenzarán a aparecer cuando visitantes de tu sitio público acepten las estadísticas opcionales. Las estadísticas históricas de arriba se conservan.</p></article>:<>
        <div className={estilos.distribuciones}>
          <Distribucion titulo="Países" subtitulo="Ubicación aproximada de la conexión" Icon={Globe2} filas={data.paises} total={data.visitas} nombre={nombrePais}/>
          <Distribucion titulo="Dispositivos" subtitulo="Categoría aproximada del navegador" Icon={MonitorSmartphone} filas={data.dispositivos} total={data.visitas} nombre={k=>nombreDispositivo[k as Dispositivo]??"Sin determinar"}/>
          <Distribucion titulo="Procedencia" subtitulo="Origen disponible de las visitas" Icon={Compass} filas={data.fuentes} total={data.visitas} nombre={k=>nombreFuente[k as Fuente]??"Otros"}/>
        </div>
        <article className={ui.panel}>
          <div className={ui.panelHead}><div><h3>Horarios de actividad</h3><p>Distribución acumulada por hora del día (UTC).</p></div><span className={ui.icon}><Clock3 size={19}/></span></div>
          <div className={estilos.horas} aria-label="Visitas por hora UTC">
            {Array.from({length:24},(_,hora)=>{
              const n=data.horas.find(h=>Number(h.hora)===hora)?.total??0;
              const max=Math.max(1,...data.horas.map(h=>Number(h.total)));
              return <div className={estilos.hora} key={hora} title={String(hora).padStart(2,"0")+":00 UTC · "+formato(n)+" visitas"}><i style={{height:100*Number(n)/max+"%"}}/><span>{String(hora).padStart(2,"0")}</span></div>;
            })}
          </div>
          <details className={estilos.detalles}><summary>Ver valores por hora</summary><div className={estilos.horasDetalle}>{Array.from({length:24},(_,h)=><div key={h}><span>{String(h).padStart(2,"0")}:00</span><strong>{formato(data.horas.find(d=>Number(d.hora)===h)?.total??0)}</strong></div>)}</div></details>
        </article>
      </>}
      <p className={ui.footnote}>Esta sección es una muestra opcional, no equivale a todos los eventos. Un mismo navegador puede contarse nuevamente otro día o si cambia su almacenamiento. Países y dispositivos son aproximados; algunos enlaces no transmiten la referencia. Se reducen las recargas repetidas y robots conocidos, pero no se garantiza eliminar todo el tráfico artificial.</p>
    </>}
  </section>;
}
