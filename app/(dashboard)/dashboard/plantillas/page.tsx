"use client";

import { useRouter } from "next/navigation";
import GaleriaAlta, { type PlantillaAlta } from "@/components/auth/GaleriaAlta";

export default function PlantillasDashboard() {
  const router = useRouter();

  function elegir(plantilla: PlantillaAlta) {
    const id = typeof plantilla === "object" ? plantilla.id : plantilla;
    router.push(`/dashboard/editor?plantilla=${encodeURIComponent(id)}`);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <GaleriaAlta onElegir={elegir} soloPaginas />
    </main>
  );
}
