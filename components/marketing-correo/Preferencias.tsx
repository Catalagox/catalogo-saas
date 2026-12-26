"use client";
import { useState } from "react";
import { TEXTO_CONSENTIMIENTO } from "@/lib/marketing/modelo";

export default function Preferencias({inicial}:{inicial:boolean}) {
  const [acepta,setAcepta] = useState(inicial);
  const [guardando,setGuardando] = useState(false);
  const [estado,setEstado] = useState("");
  const [error,setError] = useState(false);
  async function guardar(valor:boolean) {
    setGuardando(true); setEstado(""); setError(false);
    try {
      const r = await fetch("/api/marketing/preferencias", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({acepta:valor})});
      const data = await r.json();
      if (!r.ok || typeof data.acepta !== "boolean") throw new Error(data.error||"No se pudo guardar.");
      setAcepta(data.acepta);
      setEstado(data.acepta ? "Permiso guardado. Puedes retirarlo aquí cuando quieras." : "Preferencia guardada. No recibirás publicidad de Linkes.bio.");
    } catch (e) {setError(true);setEstado(e instanceof Error?e.message:"No se pudo guardar.");}
    finally {setGuardando(false);}
  }
  return <div className="space-y-5">
    <p className="text-sm font-medium text-emerald-300">Estado: {acepta?"Aceptas recibir novedades":"No tienes permiso publicitario activo"}</p>
    <p className="leading-relaxed text-zinc-300">{TEXTO_CONSENTIMIENTO}</p>
    <div className="flex flex-col gap-3 sm:flex-row">
      <button disabled={guardando||acepta} onClick={()=>guardar(true)} className="rounded-lg bg-[#1ed760] px-5 py-3 font-semibold text-black disabled:opacity-50">Sí, quiero recibir novedades</button>
      <button disabled={guardando} onClick={()=>guardar(false)} className="rounded-lg border border-white/20 px-5 py-3 font-medium text-white disabled:opacity-50">No recibir publicidad</button>
    </div>
    {estado && <p role={error?"alert":"status"} className={error?"text-red-300":"text-emerald-300"}>{estado}</p>}
    <p className="text-sm text-zinc-400">Esta decisión no modifica los mensajes necesarios para la seguridad de la cuenta, un pago o el servicio.</p>
  </div>;
}
