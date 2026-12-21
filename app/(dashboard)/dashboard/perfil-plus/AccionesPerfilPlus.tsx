"use client";
import { iniciarCheckout } from "@/components/analitica/Medicion";

import { useState } from "react";
import PricingCard from "@/components/marketing/PricingCard";

export default function AccionesPerfilPlus({ activo, tieneCliente }: { activo: boolean; tieneCliente: boolean }) {
  const [cargando, setCargando] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");

  async function continuar(periodo: string) {
    if (cargando) return;
    setCargando(periodo);
    setAviso("");
    try {
      const respuesta = await fetch("/api/perfil-plus/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodo }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok || !datos.url) throw new Error(datos.error ?? "No pudimos abrir Stripe.");
      iniciarCheckout(datos.medicion);
      window.location.assign(datos.url);
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "No pudimos abrir Stripe.");
      setCargando(null);
    }
  }

  const beneficios = [
    "Oculta el crédito de Linkes.bio",
    "Consulta las visitas y los clics por enlace",
  ];

  return (
    <>
      {!activo && (
        <div className="grid items-stretch gap-5 md:grid-cols-2">
          <PricingCard title="Perfil Plus mensual" price="2" period="/mes"
            badgeText="Pago mensual" badgeColor="bg-emerald-50 text-emerald-800"
            features={beneficios} isLoading={cargando === "mensual"} isDisabled={Boolean(cargando)}
            onSubmit={() => void continuar("mensual")} />
          <PricingCard title="Perfil Plus anual" price="14,40" period="/año"
            badgeText="Ahorra 40 %" badgeColor="bg-emerald-700 text-white"
            subPriceText="Equivale a USD 1,20 al mes" isPopular
            features={beneficios} isLoading={cargando === "anual"} isDisabled={Boolean(cargando)}
            onSubmit={() => void continuar("anual")} />
        </div>
      )}
      {tieneCliente && <button type="button" disabled={Boolean(cargando)} onClick={() => void continuar("portal")} className="mt-4 rounded-xl border border-[var(--border-card)] px-4 py-2 text-sm font-semibold">
        Gestionar suscripción
      </button>}
      {cargando && <p role="status" className="mt-3 text-sm">Abriendo Stripe…</p>}
      {aviso && <p role="alert" className="mt-3 text-sm text-red-600">{aviso}</p>}
    </>
  );
}
