"use client";
import { medir } from "@/components/analitica/Medicion";

import { useEffect, useRef, useState } from "react";
import { LayoutGrid, Monitor, Smartphone, Store, X } from "lucide-react";
import EditorPreview from "@/components/dashboard/editor/EditorPreview";
import { obtenerDemoPlantilla } from "@/lib/tienda-diseno/demo";
import { PLANTILLAS } from "@/lib/tienda-diseno/plantillas";
import type { PlantillaId } from "@/lib/tienda-diseno/types";

import { crearBloquesBienvenida } from "@/lib/sitios/bienvenida";
import BloquesPagina from "@/components/public/BloquesPagina";
import { cargarBloques, esPerfilEnlaces, leerDisenoPerfil } from "@/lib/sitios/bloques";
import estilos from "./GaleriaAlta.module.css";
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

function VistaPagina({ seleccion }: { seleccion: "bienvenida" | PlantillaPagina }) {
  const bloques = seleccion === "bienvenida" ? crearBloquesBienvenida()
    : cargarBloques({ bloques: seleccion.bloques, titulo: seleccion.nombre, texto_boton: "", url_boton: "" });
  const perfilDemo = typeof seleccion === "object" && seleccion.id === "perfil-enlaces" && esPerfilEnlaces(bloques);
  const tituloPerfil = perfilDemo ? bloques.find((bloque) => bloque.tipo === "titulo") : null;

  return (
    <BloquesPagina
      bloques={tituloPerfil ? bloques.map((bloque) => bloque === tituloPerfil
        ? { ...bloque, texto: "Carlos Rosario" } : bloque) : bloques}
      vistaPrevia
      diseno={perfilDemo ? { ...leerDisenoPerfil(bloques), foto: "/plantillas/perfil-enlaces-demo.webp" } : undefined}
    />
  );
}

const categorias = [
  { id: "todas", titulo: "Todas", icono: LayoutGrid },
  { id: "paginas", titulo: "Páginas y perfiles gratis", icono: Monitor },
  { id: "tiendas", titulo: "Tiendas online", icono: Store },
] as const;

export default function GaleriaAlta({
  onElegir,
  retomando = false,
  soloPaginas = false,
  plantillasDemo,
  vistaInicial = null,
  categoriaInicial = "todas",
  contextoDashboard,
  tipoAlta,
  accionOtroTipo,
}: {
  contextoDashboard?: "pagina_web" | "tienda";
  tipoAlta?: "pagina_web" | "tienda";
  accionOtroTipo?: { texto: string; ejecutar: (id: PlantillaAlta) => void };
  categoriaInicial?: (typeof categorias)[number]["id"];
  retomando?: boolean;
  soloPaginas?: boolean;
  plantillasDemo?: PlantillaPagina[];
  vistaInicial?: PlantillaAlta | null;
  onElegir: (id: PlantillaAlta) => void;
}) {
  const [vista, setVista] = useState<PlantillaAlta | null>(vistaInicial);
  const [plantillasPagina, setPlantillasPagina] = useState<PlantillaPagina[]>([]);
  const [intento, reintentar] = useState(0);
  const [cargando, setCargando] = useState(!plantillasDemo);
  const [errorPlantillas, setErrorPlantillas] = useState(false);
  const [dispositivo, setDispositivo] = useState<"escritorio" | "movil">("movil");
  const [categoria, setCategoria] = useState<(typeof categorias)[number]["id"]>(categoriaInicial);
  const dialog = useRef<HTMLDialogElement>(null);
  const paginas: PlantillaAlta[] = ["bienvenida", ...(plantillasDemo ?? plantillasPagina)];
  const plantilla = typeof vista === "object" ? vista : opciones.find((opcion) => opcion.id === vista);
  const demo = typeof vista === "string" && vista !== "bienvenida" ? obtenerDemoPlantilla(vista) : null;
  const vistaPagina = vista === "bienvenida" || (vista && typeof vista === "object") ? vista : null;
  const compatible = !contextoDashboard || Boolean(vistaPagina) === (contextoDashboard === "pagina_web");
  const selecciones: PlantillaAlta[] = [
    ...(tipoAlta !== "tienda" && categoria !== "tiendas" ? paginas : []),
    ...(!soloPaginas && tipoAlta !== "pagina_web" && categoria !== "paginas" ? PLANTILLAS.map(({ id }) => id) : []),
  ];

  useEffect(() => {
    if (plantillasDemo) return;
    let activa = true;
    async function cargarPlantillas() {
      const { data, error } = await supabase.from("plantillas_pagina")
        .select("id, nombre, descripcion, bloques")
        .order("nombre");
      if (!activa) return;
      setCargando(false);
      setErrorPlantillas(Boolean(error));
      setPlantillasPagina(data ?? []);
    }

    void cargarPlantillas();
    return () => { activa = false; };
  }, [plantillasDemo, intento]);

  useEffect(() => {
    if (vista && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [vista]);

  return (
    <div className={`${estilos.galeria}${!soloPaginas && !plantillasDemo && !contextoDashboard ? ` ${estilos.galeriaRegistro}` : ""}`}>
      <header className={estilos.encabezado}>
        {!retomando && !soloPaginas && !plantillasDemo && !contextoDashboard && <p className={estilos.paso}>Paso 1 de 3</p>}
        <h1>{contextoDashboard || plantillasDemo ? "Explora las plantillas" : "Elige tu plantilla"}</h1>
        <p>{contextoDashboard ? "Explora todos los diseños. Aplica los compatibles a tu sitio actual y previsualiza los demás sin modificar tu contenido." : tipoAlta==="tienda" ? "Elige el diseño de tu nueva tienda. Tu perfil conservará sus datos y su dirección." : tipoAlta==="pagina_web" ? "Elige el diseño de tu perfil. Tu tienda conservará sus datos y su dirección." : soloPaginas
          ? "Prueba otro diseño con tu contenido y revísalo antes de publicar."
          : "Para compartir enlaces o presentar tus servicios, elige una página gratis. Para vender productos, elige una tienda de pago."}</p>
      </header>

      {!soloPaginas && !tipoAlta && (
        <div role="group" aria-label="Filtrar plantillas" className={estilos.filtros}>
          {categorias.map(({ id, titulo, icono: Icono }) => (
            <button key={id} type="button" aria-pressed={categoria === id} onClick={() => setCategoria(id)}>
              <Icono size={16} aria-hidden="true" /> {titulo}
            </button>
          ))}
        </div>
      )}

      {errorPlantillas && <p role="status">Algunos diseños gratuitos no se pudieron cargar. <button type="button" className="underline" onClick={() => { setCargando(true); setErrorPlantillas(false); reintentar(i => i+1); }}>Reintentar</button></p>}

      {cargando && categoria !== "tiendas" ? <p role="status" className="py-8">Cargando diseños…</p> :
      <div className={estilos.cuadricula}>
        {selecciones.map((seleccion) => {
          const pagina = seleccion === "bienvenida" || typeof seleccion === "object" ? seleccion : null;
          const opcion = typeof seleccion === "object" ? seleccion : opciones.find((item) => item.id === seleccion);
          if (!opcion) return null;

          return (
            <article key={(pagina ? "pagina-" : "tienda-")+opcion.id}>
            <div className={estilos.tarjeta}>
              <div
                className={estilos.miniatura}
                aria-hidden="true"
                ref={(elemento) => { if (elemento) elemento.inert = true; }}
              >
                {pagina ? (
                  <div className={estilos.paginaMiniatura}>
                    <VistaPagina seleccion={pagina} />
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={seleccion === "clasica" ? "/plantillas/clasica-movil.webp" : "/plantillas/moderna-movil.webp"} alt="" loading="lazy" />
                )}
              </div>
              <button
                type="button"
                className={estilos.abrir}
                aria-label={`Vista previa de ${opcion.nombre}, ${pagina ? "gratis" : "de pago"}`}
                onClick={() => { setDispositivo("movil"); setVista(seleccion); }}
              >
                <span className={`${estilos.tipo} ${pagina ? estilos.gratis : estilos.dePago}`}>
                  {pagina ? "Gratis" : "De pago"}
                </span>
              </button>
            </div>
            <button type="button" className="w-full py-3 text-left" onClick={() => { setDispositivo("movil"); setVista(seleccion); }}>
              <span className="block font-bold">{opcion.nombre}</span>
              <span className="text-sm text-[var(--acento)]">{contextoDashboard && Boolean(pagina) !== (contextoDashboard === "pagina_web") ? "Explorar diseño →" : "Ver vista previa →"}</span>
            </button>
            </article>
          );
        })}
      </div>}

      <dialog
        ref={dialog}
        aria-labelledby="titulo-vista-plantilla"
        onClose={() => setVista(null)}
        className={estilos.dialogo}
      >
        {plantilla && (
          <div className={estilos.dialogoContenido}>
            <header className={estilos.barra}>
              <h2 id="titulo-vista-plantilla">{plantilla.nombre}</h2>
              <button type="button" aria-label="Cerrar vista previa" onClick={() => dialog.current?.close()}>
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div className={estilos.vista}>
              {demo && (
                <EditorPreview
                  datos={demo}
                  dispositivo={dispositivo}
                  modoSeleccion={false}
                  seccionSeleccionada={null}
                  onSeleccionarSeccion={() => {}}
                />
              )}
              {vistaPagina && (
                <div className={`${estilos.pagina} ${dispositivo === "movil" ? estilos.movil : ""}`}>
                  <VistaPagina seleccion={vistaPagina} />
                </div>
              )}
            </div>
            <footer className={estilos.barra}>
              <div role="group" aria-label="Tamaño de la vista previa" className={estilos.dispositivos}>
                <button type="button" aria-label="Móvil" aria-pressed={dispositivo === "movil"} onClick={() => setDispositivo("movil")}>
                  <Smartphone size={18} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Escritorio" aria-pressed={dispositivo === "escritorio"} onClick={() => setDispositivo("escritorio")}>
                  <Monitor size={18} aria-hidden="true" />
                </button>
              </div>
              {contextoDashboard && !compatible && <p className={estilos.aviso}>{accionOtroTipo ? "Este diseño corresponde a tu otro tipo de sitio." : "Vista previa de otro tipo de sitio. La creación de un segundo sitio aún no está disponible."}</p>}
              <button type="button" className={estilos.elegir} onClick={() => {
                dialog.current?.close();
                if (vista && compatible) {
                  if (!plantillasDemo) medir("plantilla_seleccionada");
                  onElegir(vista);
                } else if (vista) accionOtroTipo?.ejecutar(vista);
              }}>
                {contextoDashboard ? compatible ? "Probar en mi sitio" : accionOtroTipo?.texto ?? "Volver a plantillas" : plantillasDemo ? "Crear cuenta" : soloPaginas ? "Probar en el editor" : demo ? retomando ? "Ver opciones de pago" : "Elegir tienda de pago" : "Usar esta plantilla"}
              </button>
            </footer>
          </div>
        )}
      </dialog>
    </div>
  );
}
