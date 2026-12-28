"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Mail, X } from "lucide-react";
import Link from "next/link";
import { esUuid, PREFERENCIAS, TEXTO_CONSENTIMIENTO, VERSION_CONSENTIMIENTO } from "@/lib/marketing/modelo";
import { hostParaPreferencias, rutaParaPreferencias } from "@/lib/marketing/preferencia-visible";

type Aviso = { cuenta: string; ruta: string };
const claveSesion = (cuenta:string) => "linkes-novedades-pospuesto:" + VERSION_CONSENTIMIENTO + ":" + cuenta;
export default function AvisoPreferencias() {
  const pathname = usePathname();
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [guardado, setGuardado] = useState("");
  const enCurso = useRef(false);
  const pospuestos = useRef(new Set<string>());
  useEffect(() => {
    setAviso(null);
    setError("");
    setGuardado("");
    if (!pathname || !rutaParaPreferencias(pathname) || !hostParaPreferencias(window.location.hostname)) return;
    const controlador = new AbortController();
    void (async () => {
      try {
        const r = await fetch("/api/marketing/preferencias", {cache:"no-store",signal:controlador.signal,credentials:"same-origin"});
        if (!r.ok) return;
        const data = await r.json();
        if (controlador.signal.aborted || data.pendiente !== true || !esUuid(data.cuenta)) return;
        if (pospuestos.current.has(data.cuenta)) return;
        try { if (sessionStorage.getItem(claveSesion(data.cuenta))) return; } catch { /* almacenamiento opcional */ }
        setAviso({cuenta:data.cuenta,ruta:pathname});
      } catch { /* Nunca bloquear el acceso si falla la consulta. */ }
    })();
    return () => controlador.abort();
  }, [pathname]);

  function ocultar(cuenta:string) {
    pospuestos.current.add(cuenta);
    try {sessionStorage.setItem(claveSesion(cuenta),"1");} catch { /* sesión en memoria */ }
    setAviso(null);
  }
  async function elegir(acepta:boolean) {
    if (!aviso || enCurso.current || aviso.ruta !== pathname) return;
    const actual = aviso;
    enCurso.current = true;
    setGuardando(true);
    setError("");
    try {
      const r = await fetch("/api/marketing/preferencias",{
        method:"POST",headers:{"Content-Type":"application/json"},
        credentials:"same-origin",body:JSON.stringify({acepta,cuenta:actual.cuenta}),
      });
      const datos=await r.json();
      if(!r.ok || datos.acepta !== acepta) throw new Error(datos.error || "No se pudo guardar tu elección.");
      ocultar(actual.cuenta);
      setGuardado(acepta?"Preferencia guardada. Puedes cambiarla cuando quieras.":"Preferencia guardada. No recibirás publicidad.");
    } catch (e) {setError(e instanceof Error?e.message:"No se pudo guardar. Intenta de nuevo.");}
    finally {enCurso.current=false;setGuardando(false);}
  }
  if (!pathname || !rutaParaPreferencias(pathname)) return null;
  return <>
    <div className="sr-only" role="status" aria-live="polite">{guardado}</div>
    {aviso?.ruta===pathname && <aside aria-labelledby="linkes-novedades-titulo" className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-3 right-3 z-[100] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-xl border border-[#39463c] bg-[#101713] p-4 text-white shadow-2xl sm:left-auto sm:right-5 sm:w-[420px] sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1ed760]/15 text-[#1ed760]"><Mail size={21} aria-hidden="true"/></div>
        <div className="min-w-0 flex-1"><h2 id="linkes-novedades-titulo" className="text-lg font-semibold leading-tight">¿Quieres recibir novedades?</h2><p className="mt-1 text-sm text-[#b7c6bb]">Linkes.bio · Preferencias de correo</p></div>
        <button type="button" disabled={guardando} onClick={()=>ocultar(aviso.cuenta)} aria-label="Más tarde" className="rounded-lg p-2 text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#1ed760] disabled:opacity-50"><X size={20}/></button>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-[#dce5df]">{TEXTO_CONSENTIMIENTO}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" disabled={guardando} onClick={()=>void elegir(true)} className="min-h-11 rounded-lg border border-[#1ed760] bg-transparent px-3 py-2 text-sm font-semibold text-[#1ed760] hover:bg-[#1ed760]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ed760] disabled:opacity-50">Sí, quiero recibirlas</button>
        <button type="button" disabled={guardando} onClick={()=>void elegir(false)} className="min-h-11 rounded-lg border border-[#78897d] bg-transparent px-3 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50">No, gracias</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#b7c6bb]">
        <Link className="underline underline-offset-2" href={PREFERENCIAS}>Preferencias de correo</Link>
        <Link className="underline underline-offset-2" href="/privacidad">Privacidad</Link>
      </div>
      <p className="mt-2 text-xs text-[#b7c6bb]">Tu elección no afecta el uso gratuito ni las funciones de tu cuenta.</p>
    </aside>}
  </>;
}
