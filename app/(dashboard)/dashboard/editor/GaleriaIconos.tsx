"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { iconosGenerales, iconosRedes, obtenerIconoPerfil } from "@/components/public/iconosPerfil";

const grupos = [
  { titulo: "Redes y plataformas", iconos: iconosRedes },
  { titulo: "Iconos generales", iconos: iconosGenerales },
];

function normalizar(texto: string) {
  return texto.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();
}

export default function GaleriaIconos({ valor, solicitud, elegir }: {
  valor?: string;
  solicitud?: object;
  elegir: (id: string) => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const dialogo = useRef<HTMLDialogElement>(null);
  const buscador = useRef<HTMLInputElement>(null);
  const titulo = useId();
  const actual = obtenerIconoPerfil(valor);
  const consulta = normalizar(busqueda);
  const resultados = grupos.map(({ titulo, iconos }) => ({
    titulo,
    iconos: iconos.filter(({ nombre, id }) => normalizar(nombre).includes(consulta) || id.includes(consulta)),
  })).filter(({ iconos }) => iconos.length > 0);

  useEffect(() => {
    const modal = dialogo.current;
    if (!solicitud || !modal || modal.open) return;
    modal.showModal();
    buscador.current?.focus();
  }, [solicitud]);

  return (
    <>
      <button type="button" onClick={() => {
        dialogo.current?.showModal();
        buscador.current?.focus();
      }}
        className="flex w-full items-center gap-3 rounded-xl border border-[var(--border-card)] px-3 py-2 text-left hover:border-green-500">
        <actual.Icono size={20} aria-hidden="true" />
        <span className="flex-1 font-medium">Cambiar icono</span>
        <span className="text-xs opacity-70">{actual.nombre}</span>
      </button>
      <dialog ref={dialogo} aria-labelledby={titulo} onClose={() => setBusqueda("")}
        onClick={(evento) => {
          if (evento.target === evento.currentTarget) evento.currentTarget.close();
        }}
        className="fixed inset-0 m-auto max-h-[80dvh] w-[calc(100%_-_2rem)] max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 backdrop:backdrop-blur-sm">
        <div className="flex max-h-[80dvh] min-h-0 flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 id={titulo} className="text-lg font-bold">Elige un icono</h2>
            <button type="button" aria-label="Cerrar galería" onClick={() => dialogo.current?.close()}
              className="rounded-full p-2 hover:bg-slate-100 focus-visible:outline-green-600">
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <div className="px-5 pt-4 sm:px-6">
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-green-600">
              <Search size={18} aria-hidden="true" className="shrink-0 text-slate-500" />
              <input ref={buscador} type="search" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)}
                aria-label="Buscar iconos" placeholder="Buscar iconos" className="w-full bg-transparent py-3 outline-none" />
            </label>
          </div>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {resultados.length === 0 && <p role="status" className="text-slate-600">No encontramos iconos con ese nombre.</p>}
            {resultados.map(({ titulo, iconos }) => (
              <section key={titulo}>
                <h3 className="mb-3 font-semibold">{titulo}</h3>
                <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 sm:grid-cols-5">
                  {iconos.map(({ id, nombre, Icono }) => (
                    <button key={id} type="button" aria-pressed={actual.id === id}
                      className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 p-2 text-xs font-medium hover:border-green-600 hover:bg-green-50 focus-visible:outline-green-600 aria-pressed:border-green-600 aria-pressed:bg-green-50"
                      onClick={() => {
                        elegir(id);
                        dialogo.current?.close();
                      }}>
                      <Icono size={22} aria-hidden="true" />
                      {nombre}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
