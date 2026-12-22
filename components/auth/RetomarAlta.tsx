"use client";

import { guardarTipoActivo } from "@/lib/sitios/seleccion";
import { useRef, useState } from "react";
import GaleriaAlta, { type PlantillaAlta } from "./GaleriaAlta";

export default function RetomarAlta() {
  const [elegida, elegir] = useState<PlantillaAlta | null>(null);
  const [ocupado, esperar] = useState(false);
  const [error, mostrarError] = useState("");
  const enviando = useRef(false);

  if (!elegida) return <GaleriaAlta onElegir={elegir} retomando />;
  const gratis = typeof elegida === "object" || elegida === "bienvenida";
  const id = typeof elegida === "object" ? elegida.id : elegida;

  async function continuar() {
    if (enviando.current) return;
    enviando.current = true;
    esperar(true);
    mostrarError("");
    if (!gratis) {
      guardarTipoActivo("tienda");
      window.location.assign("/suscripcion");
      return;
    }
    try {
      const respuesta = await fetch("/api/checkout/elegir-pagina-gratis", { method: "POST" });
      const datos = await respuesta.json();
      if (!respuesta.ok || !datos.ok) {
        mostrarError(datos.error || "No pudimos confirmar el estado de tu pago. Vuelve a intentarlo.");
      } else {
        guardarTipoActivo("pagina_web");
        window.location.replace("/dashboard/editor?alta=1&plantilla=" + encodeURIComponent(id));
        return;
      }
    } catch {
      mostrarError("No pudimos conectar con el servidor. Revisa tu conexión y vuelve a intentarlo.");
    }
    enviando.current = false;
    esperar(false);
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-slate-50 px-4 py-8 text-slate-900">
      <section className="w-full max-w-md rounded-3xl bg-white p-6 shadow-lg">
        <h1 className="text-2xl font-bold">{gratis ? "Crear mi página gratis" : "Activar mi tienda"}</h1>
        <p className="my-5 leading-relaxed">{gratis
          ? "Conservarás tu nombre y tu dirección. Al continuar, cerraremos el intento de pago pendiente y podrás editar tu página gratis."
          : "Para activar tu tienda, elige un plan y completa el pago. Conservaremos tu borrador anterior. Después del pago podrás elegir el diseño en Tienda online."}</p>
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 font-semibold text-red-800">{error}</p>}
        <button type="button" disabled={ocupado} onClick={continuar} className="w-full rounded-xl bg-green-700 p-3 font-semibold text-white disabled:opacity-60">
          {ocupado ? "Un momento…" : gratis ? "Continuar gratis" : "Ver planes de tienda"}
        </button>
        <button type="button" disabled={ocupado} onClick={() => { mostrarError(""); elegir(null); }} className="mt-2 w-full p-3 font-semibold">
          Volver a las plantillas
        </button>
      </section>
    </main>
  );
}
