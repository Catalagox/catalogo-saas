"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PLANTILLAS } from "@/lib/tienda-diseno/plantillas";
import GaleriaAlta, { type PlantillaAlta, type PlantillaPagina } from "@/components/auth/GaleriaAlta";

const plantillasDemo: PlantillaPagina[] = [{
  id: "perfil-enlaces",
  nombre: "Perfil de enlaces",
  descripcion: "",
  bloques: [
    { id: "titulo", tipo: "titulo", texto: "Carlos Rosario", estilo: "perfil-enlaces", disenoPerfil: { fondo: "#35544d" } },
    { id: "descripcion", tipo: "texto", texto: "Encuentra aquí mis redes y formas de contacto." },
    { id: "instagram", tipo: "enlace", texto: "Instagram", icono: "instagram" },
    { id: "tiktok", tipo: "enlace", texto: "TikTok", icono: "tiktok" },
    { id: "facebook", tipo: "enlace", texto: "Facebook", icono: "facebook" },
    { id: "youtube", tipo: "enlace", texto: "YouTube", icono: "youtube" },
    { id: "web", tipo: "enlace", texto: "Mi sitio web", icono: "web" },
  ],
}];

function DemosPlantillas() {
  const router = useRouter();

  const demo = useSearchParams().get("demo");
  const vistaInicial: PlantillaAlta | null = demo === "bienvenida" ? demo
    : PLANTILLAS.find(({ id }) => id === demo)?.id ?? plantillasDemo.find(({ id }) => id === demo) ?? null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <GaleriaAlta key={demo ?? "galeria"} onElegir={() => router.push("/auth?modo=registro")} plantillasDemo={plantillasDemo} vistaInicial={vistaInicial} />
    </section>
  );
}

export default function PlantillasPublicas() {
  return <Suspense><DemosPlantillas /></Suspense>;
}
