"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Eye, Globe, X } from "lucide-react";
import EditorPreview from "@/components/dashboard/editor/EditorPreview";
import { obtenerDemoPlantilla } from "@/lib/tienda-diseno/demo";
import { PLANTILLAS } from "@/lib/tienda-diseno/plantillas";
import type { PlantillaId } from "@/lib/tienda-diseno/types";

import { crearBloquesBienvenida } from "@/lib/sitios/bienvenida";
import BloquesPagina from "@/components/public/BloquesPagina";
import { cargarBloques, esPerfilEnlaces, leerDisenoPerfil } from "@/lib/sitios/bloques";
import { supabase } from "@/lib/supabaseClient";

export type PlantillaPagina = { id: string; nombre: string; descripcion: string; bloques: unknown };
export type PlantillaAlta = "bienvenida" | PlantillaId | PlantillaPagina;

const opciones = [
  {
    id: "bienvenida" as const,
    nombre: "Bienvenida",
    descripcion: "Una página sencilla para presentar tu negocio y compartir un enlace.",
  },
  ...PLANTILLAS,
];

export default function GaleriaAlta({
  onElegir,
  soloPaginas = false,
  plantillasDemo,
  vistaInicial = null,
}: {
  soloPaginas?: boolean;
  plantillasDemo?: PlantillaPagina[];
  vistaInicial?: PlantillaAlta | null;
  onElegir: (id: PlantillaAlta) => void;
}) {
  const [vista, setVista] = useState<PlantillaAlta | null>(vistaInicial);
  const [plantillasPagina, setPlantillasPagina] = useState<PlantillaPagina[]>([]);
  const [errorPlantillas, setErrorPlantillas] = useState(false);
  const [dispositivo, setDispositivo] = useState<"escritorio" | "movil">("escritorio");
  const dialog = useRef<HTMLDialogElement>(null);
  const paginas: PlantillaAlta[] = ["bienvenida", ...(plantillasDemo ?? plantillasPagina)];
  const plantilla = typeof vista === "object" ? vista : opciones.find((opcion) => opcion.id === vista);
  const demo = typeof vista === "string" && vista !== "bienvenida" ? obtenerDemoPlantilla(vista) : null;
  const bloques = vista === "bienvenida" ? crearBloquesBienvenida()
    : plantilla && "bloques" in plantilla
    ? cargarBloques({ bloques: plantilla.bloques, titulo: plantilla.nombre, texto_boton: "", url_boton: "" })
    : null;

  useEffect(() => {
    if (plantillasDemo) return;
    let activa = true;
    async function cargarPlantillas() {
      const { data, error } = await supabase.from("plantillas_pagina")
        .select("id, nombre, descripcion, bloques")
        .order("nombre");
      if (!activa) return;
      setErrorPlantillas(Boolean(error));
      setPlantillasPagina(data ?? []);
    }

    void cargarPlantillas();
    return () => { activa = false; };
  }, [plantillasDemo]);

  useEffect(() => {
    if (vista && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [vista]);

  return (
    <div className="w-full max-w-6xl text-gray-900">
      {!soloPaginas && !plantillasDemo && <p className="text-sm font-semibold text-green-700">Paso 1 de 3</p>}
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{plantillasDemo ? "Explora las plantillas" : "Elige tu plantilla"}</h1>

      {!soloPaginas && (
        <nav aria-label="Categorías de plantillas" className="mt-5 flex flex-wrap gap-2">
          <a href="#paginas-web" className="rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-200">Páginas web</a>
          <a href="#tiendas-online" className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Tiendas online</a>
        </nav>
      )}
      {soloPaginas && <p className="mt-2 text-sm text-gray-600">Prueba otro diseño con tu contenido y revísalo en el editor antes de publicar.</p>}
      {errorPlantillas && <p role="status" className="mt-4 text-sm text-gray-600">No pudimos cargar las plantillas adicionales de página web.</p>}
      {([
        { id: "paginas-web", titulo: "Páginas web", items: paginas, gratis: true },
        { id: "tiendas-online", titulo: "Tiendas online", items: PLANTILLAS.map(({ id }) => id), gratis: false },
      ]).filter((categoria) => categoria.gratis || !soloPaginas).map(({ id, titulo, items, gratis }) => (
        <section key={id} id={id} className="mt-9 scroll-mt-28">
          <h2 className="mb-4 text-xl font-bold sm:text-2xl">{titulo}</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {items.map((seleccion) => {
              const opcion = typeof seleccion === "object" ? seleccion : opciones.find((item) => item.id === seleccion);
              if (!opcion) return null;
              const imagen = opcion.id === "bienvenida" ? "/plantillas/bienvenida-miniatura.webp"
                : opcion.id === "clasica" ? "/plantillas/Clasica.png"
                : opcion.id === "moderna" ? "/plantillas/Moderna.png"
                : opcion.id === "perfil-enlaces" ? "/plantillas/perfil-enlaces-miniatura.webp"
                : undefined;

              return (
                <article key={opcion.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                  <div className="flex items-center justify-between gap-3 px-5 py-4">
                    <h3 className="text-lg font-bold">{opcion.nombre}</h3>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${gratis ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"}`}>
                      {gratis ? "Gratis" : "De pago"}
                    </span>
                  </div>
                  <button type="button" aria-label={`Vista previa de ${opcion.nombre}`}
                    onClick={() => { setDispositivo("escritorio"); setVista(seleccion); }}
                    className="block w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-emerald-700">
                    <div className="flex aspect-[8/5] w-full items-center justify-center overflow-hidden bg-green-50">
                      {imagen ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={imagen} alt="" loading="lazy" className={`h-full w-full ${opcion.id === "bienvenida" ? "bg-white object-contain" : "object-cover object-top"}`} />
                      ) : <Globe size={40} aria-hidden="true" />}
                    </div>
                    <span className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-emerald-800">
                      <Eye size={17} aria-hidden="true" /> Vista previa
                      <ArrowRight size={17} aria-hidden="true" className="ml-auto" />
                    </span>
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <dialog
        ref={dialog}
        aria-labelledby="titulo-vista-plantilla"
        onClose={() => setVista(null)}
        className="m-auto w-[95vw] max-w-6xl overflow-hidden rounded-2xl bg-white text-gray-900 shadow-2xl backdrop:bg-black/50"
      >
        {plantilla && (
          <div className="flex h-[85dvh] flex-col">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-4">
              <h2 id="titulo-vista-plantilla" className="font-bold">Vista previa de {plantilla.nombre}</h2>
              <div className="flex flex-wrap items-center gap-2">
                {(demo || bloques) && (
                  <button
                    type="button"
                    onClick={() => setDispositivo(dispositivo === "movil" ? "escritorio" : "movil")}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold"
                  >
                    {dispositivo === "movil" ? "Ver en escritorio" : "Ver en móvil"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    dialog.current?.close();
                    if (vista) onElegir(vista);
                  }}
                  className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700"
                >
                  {plantillasDemo ? "Crear cuenta" : soloPaginas ? "Probar en el editor" : demo ? "Elegir y continuar al pago" : "Elegir plantilla"}
                </button>
                <button
                  type="button"
                  aria-label="Cerrar vista previa"
                  onClick={() => dialog.current?.close()}
                  className="rounded-lg border border-gray-300 p-2"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </header>
            <div className="min-h-0 flex-1 overflow-auto">
              {demo ? (
                <EditorPreview
                  datos={demo}
                  dispositivo={dispositivo}
                  modoSeleccion={false}
                  seccionSeleccionada={null}
                  onSeleccionarSeccion={() => {}}
                />
              ) : bloques ? (
                <div className={`mx-auto flex min-h-full flex-col ${dispositivo === "movil" ? "max-w-[390px] border-x border-slate-200" : ""}`}>
                  <BloquesPagina
                    bloques={esPerfilEnlaces(bloques)
                      ? bloques.map((bloque, indice) => indice === bloques.findIndex((item) => item.tipo === "titulo")
                        ? { ...bloque, texto: "Carlos Rosario" } : bloque)
                      : bloques}
                    vistaPrevia
                    diseno={esPerfilEnlaces(bloques)
                      ? { ...leerDisenoPerfil(bloques), foto: "/plantillas/perfil-enlaces-demo.webp" }
                      : undefined}
                  />
                </div>
              ) : (
                <div className="p-8 text-center">
                  <h3 className="text-3xl font-bold">Bienvenido a mi negocio</h3>
                  <span className="mt-6 inline-flex rounded-xl bg-green-600 px-5 py-3 font-semibold text-white">
                    Contáctanos
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
