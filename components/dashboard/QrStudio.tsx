"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "react-qr-code";
import { Download, Palette, RotateCcw, ShieldCheck } from "lucide-react";
import { contrasteQR, normalizarEstiloQR, QR_INICIAL, type EstiloQR } from "@/lib/sitios/estilo-qr";

const PRESETS = [
  {nombre:"Clásico",color:"#101010",fondo:"#ffffff"},
  {nombre:"Linkes",color:"#103a26",fondo:"#e7f9ee"},
  {nombre:"Océano",color:"#113a70",fondo:"#eff6ff"},
  {nombre:"Lavanda",color:"#4c1d70",fondo:"#faf3ff"},
  {nombre:"Café",color:"#4a2c21",fondo:"#fff5e7"},
];
const buttonClass="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-card)] px-3 py-2.5 text-sm font-semibold hover:bg-[var(--bg-card-hover)] disabled:opacity-50";

export default function QrStudio({url,sitioId,slug}:{url:string;sitioId:string;slug:string}){
  const [estilo,setEstilo]=useState<EstiloQR>(QR_INICIAL);
  const [cargado,setCargado]=useState(false);
  const [exportando,setExportando]=useState(false);
  const [mensaje,setMensaje]=useState("");
  const svgRef=useRef<SVGSVGElement>(null);
  const storageKey="linkes:qr:v2:"+sitioId;
  useEffect(()=>{
    try{
      const guardado=localStorage.getItem(storageKey);
      if(guardado)setEstilo(normalizarEstiloQR(JSON.parse(guardado)));
    }catch{/* Navegador sin almacenamiento disponible. */}
    setCargado(true);
  },[storageKey]);
  useEffect(()=>{
    if(!cargado)return;
    try{localStorage.setItem(storageKey,JSON.stringify(estilo));}catch{/* No impide descargar. */}
  },[cargado,estilo,storageKey]);
  const contraste=contrasteQR(estilo.color,estilo.fondo);
  const valido=contraste>=4.5;
  const ancho=360;
  const alto=estilo.tarjeta?416:360;
  function actualizar(cambio:Partial<EstiloQR>){
    setEstilo(prev=>({...prev,...cambio}));setMensaje("");
  }
  const download=(blob:Blob,extension:string)=>{
    const uri=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=uri;a.download=`qr-${slug}.${extension}`;
    document.body.appendChild(a);a.click();a.remove();
    window.setTimeout(()=>URL.revokeObjectURL(uri),30000);
  };
  async function exportar(formato:"svg"|"png"){
    if(!svgRef.current||!valido||exportando)return;
    setExportando(true);setMensaje("");
    let uri:string|undefined;
    try{
      // El SVG exportado contiene fondo, margen y QR; no depende de estilos externos.
      const clone=svgRef.current.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("xmlns","http://www.w3.org/2000/svg");
      clone.setAttribute("width",String(ancho));clone.setAttribute("height",String(alto));
      clone.removeAttribute("class");clone.removeAttribute("style");
      const blob=new Blob([new XMLSerializer().serializeToString(clone)],{type:"image/svg+xml;charset=utf-8"});
      if(formato==="svg"){download(blob,"svg");return;}
      uri=URL.createObjectURL(blob);
      const image=new Image();
      image.src=uri;
      await image.decode();
      const canvas=document.createElement("canvas");
      canvas.width=ancho*4;canvas.height=alto*4;
      const ctx=canvas.getContext("2d");
      if(!ctx)throw new Error("Canvas no disponible");
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const png=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"));
      if(!png)throw new Error("No se pudo preparar el PNG");
      download(png,"png");
    }catch{
      setMensaje("No pudimos preparar la descarga. Intenta nuevamente o elige el otro formato.");
    }finally{
      if(uri)URL.revokeObjectURL(uri);
      setExportando(false);
    }
  }
  return <section className="min-w-0 overflow-hidden rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)]" aria-labelledby="qr-studio-title">
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-card)] p-4 sm:p-6">
      <div className="min-w-0"><h2 id="qr-studio-title" className="flex items-center gap-2 text-xl font-bold"><Palette size={21} className="shrink-0 text-[var(--dashboard-logo-color)]"/> Diseña tu QR</h2><p className="mt-1 text-sm text-[var(--text-secondary)]">Crea una versión de tu código que combine con tu marca.</p></div>
      <button type="button" className={buttonClass} onClick={()=>{setEstilo(QR_INICIAL);setMensaje("");}}><RotateCcw size={16}/> Restablecer</button>
    </header>
    <div className="grid min-w-0 gap-0 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-w-0 flex-col items-center justify-center gap-4 bg-[var(--bg-tertiary)] p-4 sm:p-7">
        <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vista previa de tu código QR" viewBox={`0 0 ${ancho} ${alto}`} width={ancho} height={alto} className="block h-auto w-full max-w-[320px] rounded-lg shadow-sm">
          <rect width={ancho} height={alto} fill={estilo.fondo}/>
          <g transform="translate(52 52)"><QRCode value={url} size={256} level="H" fgColor={estilo.color} bgColor={estilo.fondo}/></g>
          {estilo.tarjeta && <text x="180" y="377" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="13" fontWeight="bold" fill={estilo.color}>{estilo.texto || "Escanéame"}</text>}
        </svg>
        <p className="max-w-xs break-all text-center text-xs text-[var(--text-secondary)]">{url}</p>
        <span className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${valido?"bg-emerald-500/10 text-[var(--dashboard-logo-color)]":"bg-red-500/10 text-[var(--color-danger)]"}`}><ShieldCheck size={16}/>{valido?"Contraste recomendado":"Aumenta el contraste"}</span>
      </div>
      <div className="min-w-0 space-y-5 p-4 sm:p-6">
        <fieldset><legend className="mb-3 text-sm font-bold">Combinación de colores</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PRESETS.map(preset=><button key={preset.nombre} type="button" aria-pressed={estilo.color===preset.color&&estilo.fondo===preset.fondo} onClick={()=>actualizar({color:preset.color,fondo:preset.fondo})} className="flex min-w-0 flex-col items-center gap-2 rounded-xl border border-[var(--border-card)] px-2 py-3 text-xs font-semibold aria-pressed:border-emerald-500 aria-pressed:bg-emerald-500/5 hover:bg-[var(--bg-card-hover)]"><span style={{background:preset.fondo}} className="grid h-8 w-12 place-items-center rounded-md border border-black/10"><span style={{background:preset.color}} className="h-4 w-4 rounded-sm"/></span>{preset.nombre}</button>)}
        </div></fieldset>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0 text-sm font-semibold">Código<input aria-label="Color del código" type="color" value={estilo.color} onChange={e=>actualizar({color:e.target.value})} className="mt-2 block h-12 w-full cursor-pointer rounded-lg border border-[var(--border-card)] bg-[var(--bg-main)] p-1"/><span className="mt-1 block font-mono text-xs text-[var(--text-secondary)]">{estilo.color.toUpperCase()}</span></label>
          <label className="min-w-0 text-sm font-semibold">Fondo<input aria-label="Color del fondo" type="color" value={estilo.fondo} onChange={e=>actualizar({fondo:e.target.value})} className="mt-2 block h-12 w-full cursor-pointer rounded-lg border border-[var(--border-card)] bg-[var(--bg-main)] p-1"/><span className="mt-1 block font-mono text-xs text-[var(--text-secondary)]">{estilo.fondo.toUpperCase()}</span></label>
        </div>
        <label className="flex min-h-11 items-center gap-3 rounded-xl border border-[var(--border-card)] px-3 py-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={estilo.tarjeta} onChange={e=>actualizar({tarjeta:e.target.checked})}/> Incluir texto debajo del QR</label>
        {estilo.tarjeta && <label className="block text-sm font-semibold">Texto de la tarjeta<input value={estilo.texto} maxLength={24} onChange={e=>actualizar({texto:e.target.value})} className="mt-2 w-full rounded-xl border border-[var(--border-card)] bg-[var(--bg-main)] px-3 py-3 text-sm" placeholder="Escanéame"/></label>}
        {!valido&&<p role="alert" className="text-sm text-[var(--color-danger)]">Elige un color de código oscuro y un fondo claro antes de descargar.</p>}
        <div className="grid gap-2 sm:grid-cols-2"><button onClick={()=>void exportar("png")} disabled={!valido||exportando} type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1ed760] px-3 py-3 text-sm font-bold text-[#092713] disabled:opacity-50"><Download size={16}/> PNG HD</button><button onClick={()=>void exportar("svg")} disabled={!valido||exportando} type="button" className={buttonClass}><Download size={16}/> SVG</button></div>
        {mensaje&&<p role="alert" className="text-sm text-[var(--color-danger)]">{mensaje}</p>}
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">Preferencias guardadas en este navegador. El QR conserva su margen de lectura; escanéalo antes de imprimir.</p>
      </div>
    </div>
  </section>;
}
