"use client";
import { iniciarCheckout } from "@/components/analitica/Medicion";

import { useRef, useState } from "react";
import { Sparkles } from "lucide-react";

type Opcion = "mensual" | "anual" | "portal";
export default function PerfilPlusDirecto({ activo }: { activo: boolean }) {
  const [cargando, setCargando] = useState<Opcion | null>(null);
  const [error, setError] = useState("");
  const ocupado = useRef(false);

  async function abrir(periodo: Opcion) {
    if (ocupado.current) return;
    ocupado.current = true;
    setCargando(periodo);
    setError("");
    try {
      const res = await fetch("/api/perfil-plus/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodo }),
      });
      const datos = await res.json().catch(() => null);
      if (!res.ok || !datos?.url) throw new Error(datos?.error || "No se pudo abrir Stripe.");
      iniciarCheckout(datos.medicion);
      window.location.assign(datos.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Inténtalo de nuevo.");
    } finally {
      ocupado.current = false;
      setCargando(null);
    }
  }

  function boton(periodo: Opcion, texto: string) {
    return <button type="button" disabled={Boolean(cargando)} onClick={() => void abrir(periodo)}
      className={"min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-60 " +
        (periodo === "mensual" ? "border-emerald-500 bg-emerald-50 text-emerald-900 hover:bg-emerald-100" : "border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800")}>
      {cargando === periodo ? "Abriendo Stripe…" : texto}
    </button>;
  }

  return <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
    <div className="inline-flex items-center gap-1.5 text-sm font-bold">
      <Sparkles size={17} className="text-emerald-500" aria-hidden="true" /> Perfil Plus
    </div>
    <div className="flex flex-wrap gap-2 sm:justify-end">
      {activo ? boton("portal", "Gestionar suscripción") : <>
        {boton("mensual", "USD 2 / mes")}
        {boton("anual", "USD 14,40 / año")}
      </>}
    </div>
    {error && <p role="alert" className="max-w-xs text-sm text-red-500">{error}</p>}
  </div>;
}
