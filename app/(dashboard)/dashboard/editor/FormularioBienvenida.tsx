"use client";
import { medir } from "@/components/analitica/Medicion";

import { useEffect, useRef, useState } from "react";
import ui from "./EditorPagina.module.css";
import { obtenerIconoPerfil } from "@/components/public/iconosPerfil";
import { Plus, Layers, Palette, ChevronRight, ChevronLeft, Image as Foto, Type, AlignLeft, Pencil, ArrowUp, ArrowDown, Trash2, Shapes, Smile } from "lucide-react";
import EditorSitio, { usePanelEditor, type AvisoEditor } from "@/components/dashboard/editor/EditorSitio";
import BloquesPagina from "@/components/public/BloquesPagina";
import GaleriaFondos from "@/components/dashboard/editor/GaleriaFondos";
import { accesosPerfil, enlaceHttps, esBienvenidaServicios, esPerfilEnlaces, leerDisenoPerfil, leerFuenteBienvenida, tiposBloque, type BloqueSitio, type DisenoEnlace, type DisenoPerfil, type DisenoTarjetasBienvenida, type DisenoTituloBienvenida, type SeleccionPerfil, type TipoBloque } from "@/lib/sitios/bloques";
import { serviciosEjemploBienvenida } from "@/lib/sitios/bienvenida";
import { galeriaPlantillas, imagenBienvenida } from "@/lib/sitios/galeria";
import { completarEnlace, mostrarEnlace, prefijoRed, prefijoWhatsApp } from "@/lib/sitios/enlaces-editor";
import GaleriaIconos from "./GaleriaIconos";
import RecortarFoto from "./RecortarFoto";
import { supabase } from "@/lib/supabaseClient";

const vistasPanel = [
  { id: "secciones", nombre: "Contenido", Icono: Layers },
  { id: "componentes", nombre: "Agregar", Icono: Plus },
  { id: "diseno", nombre: "Diseño", Icono: Palette },
] as const;

export default function FormularioBienvenida({
  sitioId,
  nombre,
  pais,
  inicial,
  borradorInicial = inicial,
  tieneBorrador,
  mostrarPasoAlta,
  fotoCuenta,
  rutaPublicada,
  plusActivo = false,
}: {
  sitioId: string;
  nombre: string;
  pais: string | null;
  inicial: BloqueSitio[];
  borradorInicial?: BloqueSitio[];
  tieneBorrador: boolean;
  mostrarPasoAlta: boolean;
  fotoCuenta?: string | null;
  rutaPublicada?: string;
  plusActivo?: boolean;
}) {
  const codigoWhatsApp = prefijoWhatsApp(pais);
  const perfil = esPerfilEnlaces(inicial);
  const bienvenida = esBienvenidaServicios(inicial);
  const [datos, setDatos] = useState(() => {
    if (!bienvenida || leerDisenoPerfil(inicial).titulosBienvenidaEditables || inicial.length >= 20 ||
      inicial.some((bloque) => bloque.rol === "titulo-servicios")) return inicial;
    return [...inicial, { id: "bienvenida-titulo-servicios", tipo: "titulo" as const, rol: "titulo-servicios" as const, texto: "Nuestros servicios" }];
  });
  const [rutaPublica, setRutaPublica] = useState(rutaPublicada);
  const [guardado, setGuardado] = useState(borradorInicial);
  const [diseno, setDiseno] = useState(() => ({ ...leerDisenoPerfil(inicial), ...(bienvenida ? { titulosBienvenidaEditables: true } : {}) }));
  const [vistaPanel, setVistaPanel] = useState<(typeof vistasPanel)[number]["id"]>("secciones");
  const [seleccion, setSeleccion] = useState<SeleccionPerfil | null>(null);
  const [operacion, setOperacion] = useState<"guardar" | "publicar" | null>(null);
  const [borradorDisponible, setBorradorDisponible] = useState(tieneBorrador);
  const [publicadoEnEstaSesion, setPublicadoEnEstaSesion] = useState(false);
  const [dispositivo, setDispositivo] = useState<"escritorio" | "movil">("escritorio");
  const [aviso, setAviso] = useState<AvisoEditor | null>(
    inicial !== borradorInicial
      ? { tipo: "exito", texto: "Estás probando otro diseño. Pulsa Publicar para guardar y mostrar los cambios." }
      : null,
  );
  const guardandoRef = useRef(false);
  const subiendoRef = useRef(false);
  const [subiendo, setSubiendo] = useState(false);
  const [fotoParaRecortar, setFotoParaRecortar] = useState<File>();
  const panel = usePanelEditor(subiendoRef);
  const hayCambios = !borradorDisponible || JSON.stringify(datos) !== JSON.stringify(guardado)
    || JSON.stringify(diseno) !== JSON.stringify(leerDisenoPerfil(guardado));

  const contenedor = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const idActivo = seleccion?.tipo === "bloque" ? seleccion.id : seleccion?.tipo === "foto" ? "foto" : undefined;
  useEffect(() => {
    const nodo = contenedor.current;
    const viewport = window.visualViewport;
    if (!nodo || !viewport) return;
    const ajustar = () => {
      if (viewport.scale !== 1) return;
      nodo.style.setProperty("--alto-visible", viewport.height + "px");
      nodo.style.setProperty("--desplazamiento", viewport.offsetTop + "px");
      nodo.dataset.teclado = String(window.innerHeight - viewport.height > 130);
      const campo = document.activeElement;
      if (nodo.dataset.teclado === "true" && campo instanceof HTMLElement && lista.current?.contains(campo)) {
        requestAnimationFrame(() => campo.scrollIntoView({block: "nearest"}));
      }
    };
    ajustar();
    viewport.addEventListener("resize", ajustar);
    viewport.addEventListener("scroll", ajustar);
    return () => {
      viewport.removeEventListener("resize", ajustar);
      viewport.removeEventListener("scroll", ajustar);
    };
  }, []);
  useEffect(() => {
    if (lista.current) lista.current.scrollTop = 0;
  }, [seleccion, vistaPanel]);
  const posicionActiva = datos.findIndex(b => b.id === idActivo);
  useEffect(() => {
    const visor = lienzo.current;
    if (!visor || !idActivo) return;
    const elemento = Array.from(visor.querySelectorAll<HTMLElement>("[data-bloque-editor]"))
      .find(item => item.dataset.bloqueEditor === idActivo);
    if (!elemento) return;
    elemento.dataset.activo = "true";
    const ubicar = () => {
      const caja = visor.getBoundingClientRect();
      const rect = elemento.getBoundingClientRect();
      if (rect.top < caja.top + 10 || rect.bottom > caja.bottom - 10)
        visor.scrollTop += rect.top - caja.top - (caja.height - rect.height) / 2;
    };
    const observador = new ResizeObserver(ubicar);
    observador.observe(visor);
    ubicar();
    return () => { observador.disconnect(); delete elemento.dataset.activo; };
  }, [idActivo, panel.panelAbierto, dispositivo, posicionActiva]);

  function mostrarVista(id: typeof vistaPanel) {
    setSeleccion(null);
    setVistaPanel(id);
    panel.abrirPanel();
  }

  function editarElemento(elemento: SeleccionPerfil) {
    setVistaPanel(elemento.tipo === "bloque" || elemento.tipo === "foto" ? "componentes" : "diseno");
    setSeleccion(elemento);
    panel.abrirPanel();
  }

  function cambiarDiseno(cambio: Partial<DisenoPerfil>) {
    if (guardandoRef.current) return;
    setAviso(null);
    setDiseno((actual) => ({ ...actual, ...cambio }));
  }

  async function subirFoto(foto: File) {
    if (guardandoRef.current || subiendoRef.current) return;
    subiendoRef.current = true;
    setSubiendo(true);
    setAviso(null);
    try {
      const formulario = new FormData();
      formulario.set("foto", foto);
      if (bienvenida) formulario.set("uso", "portada");
      const respuesta = await fetch("/api/perfil-plus/foto", { method: "POST", body: formulario });
      const datos = await respuesta.json();
      if (!respuesta.ok || typeof datos.ruta !== "string") throw new Error(datos.error ?? "No pudimos subir la foto.");
      cambiarDiseno({ fotoPlus: datos.ruta });
    } catch (error) {
      setAviso({ tipo: "error", texto: error instanceof Error ? error.message : "No pudimos subir la foto." });
    } finally {
      subiendoRef.current = false;
      setSubiendo(false);
    }
  }

  async function guardarParaPublicar() {

    const normalizados = datos.map((bloque) => ({
      ...bloque,
      texto: bloque.texto.trim(),
      ...(bloque.tipo === "enlace" ? { url: bloque.url?.trim() ?? "" } : {}),
    }));
    // Los bloques opcionales vacíos no representan contenido para publicar.
    const bloques = bienvenida ? normalizados.filter((bloque) => bloque.texto) : normalizados;
    const enlaceInvalido = bloques.find((bloque) => bloque.tipo === "enlace" && bloque.url && !enlaceHttps(bloque.url));
    if (enlaceInvalido) {
      setAviso({ tipo: "error", texto: `«${enlaceInvalido.texto || "Enlace"}» necesita una dirección https:// válida. Puedes dejarla vacía.` });
      editarElemento({ tipo: "bloque", id: enlaceInvalido.id });
      return;
    }
    const foto = perfil ? enlaceHttps(diseno.foto?.trim()) : null;
    if (perfil && diseno.foto?.trim() && !foto) {
      setAviso({ tipo: "error", texto: "La foto necesita una URL HTTPS válida." });
      editarElemento({ tipo: "foto" });
      return;
    }

    if ((perfil || bienvenida) && bloques[0]) {
      for (const bloque of bloques) {
        delete bloque.estilo;
        delete bloque.disenoPerfil;
      }
      bloques[0].estilo = bienvenida ? "bienvenida-servicios" : "perfil-enlaces";
      bloques[0].disenoPerfil = { ...diseno, foto: foto ?? undefined };
      if (perfil && !bienvenida) {
        bloques[0].disenoPerfil.fondo = diseno.fondoMain ?? diseno.fondo;
        delete bloques[0].disenoPerfil.fondoMain;
      }
    }
    const titulo = bloques.find((bloque) => bloque.tipo === "titulo" && !bloque.rol && bloque.texto)?.texto;
    const enlace = bloques.find((bloque) => bloque.tipo === "enlace" && enlaceHttps(bloque.url));

    if (!titulo || bloques.some((bloque) =>
      !bloque.texto || (bloque.tipo === "enlace" && bloque.url && !enlaceHttps(bloque.url)),
    )) {
      setAviso({ tipo: "error", texto: "Completa los bloques. Incluye un título y usa enlaces https:// válidos." });
      return;
    }

    setAviso(null);
    setOperacion("guardar");

    try {
      const { error } = await supabase.from("sitio_borradores").upsert({
        catalogo_id: sitioId,
        titulo,
        texto_boton: enlace?.texto ?? "",
        url_boton: enlace?.url ?? "",
        bloques,
      });
      if (error) throw error;
      setDatos(bloques);
      setGuardado(bloques);
      setDiseno(leerDisenoPerfil(bloques));
      setBorradorDisponible(true);
      setPublicadoEnEstaSesion(false);
      return true;
    } catch (error) {
      console.error("No se pudo guardar el borrador de bienvenida:", error);
      setAviso({ tipo: "error", texto: "No se pudo guardar el borrador. Inténtalo de nuevo." });
      return false;
    }
  }

  async function publicar() {
    if (guardandoRef.current || subiendoRef.current || (publicadoEnEstaSesion && !hayCambios)) return;
    guardandoRef.current = true;
    setAviso(null);
    let listo = false;
    try {
      if ((hayCambios || !borradorDisponible) && !(await guardarParaPublicar())) return;
      listo = true;
      setOperacion("publicar");
      const respuesta = await fetch("/api/sitios/publicar", { method: "POST" });
      const { slug: data, url, error, primera } = await respuesta.json();
      if (!respuesta.ok) throw new Error(error);
      if (typeof data !== "string" || !data.trim()) {
        throw new Error("No se recibió el enlace de la página.");
      }

      medir("perfil_publicado");
      if (primera) medir("primer_perfil_publicado");
      setRutaPublica(url);
      setPublicadoEnEstaSesion(true);
      setAviso({
        tipo: "exito",
        texto: "Tu página ya está publicada.",
        sitioPublicado: { ruta: url, tipo: "pagina" },
      });
    } catch (error) {
      console.error("No se pudo publicar la página:", error);
      setAviso({ tipo: "error", texto: listo
        ? "Tu borrador está guardado. No pudimos confirmar la publicación. Pulsa Publicar para reintentar."
        : "No pudimos guardar los cambios. Inténtalo de nuevo." });
    } finally {
      guardandoRef.current = false;
      setOperacion(null);
    }
  }

  function cambiarBloques(bloques: BloqueSitio[]) {
    if (guardandoRef.current) return;
    setAviso(null);
    if (bienvenida && bloques.length > 0 && !esBienvenidaServicios(bloques)) {
      setDatos([{ ...bloques[0], estilo: "bienvenida-servicios" }, ...bloques.slice(1)]);
      return;
    }
    setDatos(bloques);
  }

  function actualizar(indice: number, cambio: Partial<BloqueSitio>) {
    cambiarBloques(datos.map((bloque, i) => i === indice ? { ...bloque, ...cambio } : bloque));
  }

  function aplicarIconos({ formaIcono, fondoIcono, colorIcono }: DisenoEnlace) {
    cambiarBloques(datos.map((bloque) => bloque.tipo === "enlace" ? {
      ...bloque,
      disenoEnlace: { ...bloque.disenoEnlace, formaIcono, fondoIcono, colorIcono },
    } : bloque));
    setAviso({ tipo: "exito", texto: "Estilo aplicado a todos los iconos. Pulsa Publicar para guardar los cambios." });
  }

  const puedeAgregarServicio = bienvenida && operacion === null && !subiendo && datos.length < 20
    && datos.filter((bloque) => bloque.rol === "servicio").length < 4;

  function agregarServicio() {
    if (puedeAgregarServicio) agregarBloque("titulo", "Nuevo servicio", undefined, "servicio");
  }

  function editarNombreBienvenida() {
    if (guardandoRef.current) return;
    const marca = datos.find((bloque) => bloque.rol === "marca");
    if (marca) {
      editarElemento({ tipo: "bloque", id: marca.id });
      return;
    }
    if (datos.length >= 20) {
      setAviso({ tipo: "error", texto: "Quita un bloque para poder agregar el nombre." });
      return;
    }
    agregarBloque("titulo", nombre, undefined, "marca");
  }

  function agregarBloque(tipo: TipoBloque, texto = "", icono?: string, rol?: BloqueSitio["rol"]) {
    const id = crypto.randomUUID();
    cambiarBloques([...datos, { id, tipo, texto, icono, rol }]);
    editarElemento({ tipo: "bloque", id });
  }

  function destinoMovimiento(indice: number, paso: -1 | 1) {
    if (!bienvenida) return indice + paso;
    const grupo = (bloque: BloqueSitio) => bloque.rol === "servicio" || bloque.tipo === "enlace"
      ? bloque.rol ?? "contacto" : null;
    const actual = grupo(datos[indice]);
    if (!actual) return -1;
    for (let posicion = indice + paso; posicion >= 0 && posicion < datos.length; posicion += paso) {
      if (grupo(datos[posicion]) === actual) return posicion;
    }
    return -1;
  }

  function mover(indice: number, paso: -1 | 1) {
    const destino = destinoMovimiento(indice, paso);
    if (destino < 0 || destino >= datos.length) return;
    const bloques = [...datos];
    [bloques[indice], bloques[destino]] = [bloques[destino], bloques[indice]];
    cambiarBloques(bloques);
  }

  const vistaDiseno = { ...diseno, foto: enlaceHttps(diseno.foto?.trim()) ?? undefined };
  const inputClass = "mt-2 block w-full min-w-0 rounded-xl border border-[var(--border-card)] bg-[var(--bg-main)] px-3 py-2";

  const activo = seleccion?.tipo === "bloque" ? datos.find(b => b.id === seleccion.id) : undefined;
  const detalle = vistaPanel === "componentes" && Boolean(seleccion);
  const [guia, mostrarGuia] = useState(true);
  const tituloGuia = datos.find(b => b.tipo === "titulo" && !b.rol);
  const enlaceGuia = datos.find(b => b.tipo === "enlace" && !b.url?.trim()) ?? datos.find(b => b.tipo === "enlace");
  const [accion, indicar] = useState("Toca un texto en la vista previa o empieza por el título.");
  const navegacion = (
    <nav aria-label="Herramientas del editor" className={ui.tabs}>
      {vistasPanel.filter(({ id }) => perfil || bienvenida || id !== "diseno").map(({ id, nombre, Icono }) => (
        <button key={id} type="button" aria-pressed={!detalle && vistaPanel === id}
          onClick={() => mostrarVista(id)} disabled={subiendo || operacion !== null}>
          <Icono size={19} aria-hidden="true" />{nombre}
        </button>
      ))}
    </nav>
  );
  return (
    <>
    <div ref={contenedor} className={ui.editor} data-abierto={panel.panelAbierto || panel.arrastrando}>
    <EditorSitio
      guiaInicial={!rutaPublica && !publicadoEnEstaSesion && (
        <aside aria-label="Guía de primera publicación"
          className={`shrink-0 border-b border-[var(--border-card)] bg-[var(--bg-secondary)] px-3 py-2 text-sm lg:px-5 ${panel.panelAbierto ? "hidden lg:block" : ""}`}>
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <strong>{guia ? "Personaliza tu página" : "Primera publicación"}</strong>
            <button type="button" className="min-h-8 underline" aria-expanded={guia} onClick={() => mostrarGuia(!guia)}>{guia ? "Ocultar guía" : "Ver guía"}</button>
          </div>
          {guia && <>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={subiendo || !!operacion} className="rounded-full bg-emerald-300 px-3 py-2 font-semibold text-black"
                onClick={() => {
                  indicar("Escribe tu nombre o el de tu negocio. Revisa cómo queda en la vista previa.");
                  if (tituloGuia) editarElemento({tipo:"bloque", id:tituloGuia.id});
                  else mostrarVista("componentes");
                }}>1. Editar título</button>
              <button type="button" disabled={subiendo || !!operacion} className="rounded-full border border-[var(--border-card)] px-3 py-2 font-semibold"
                onClick={() => {
                  indicar("Agrega tu red o dirección web. Revisa también los otros botones de ejemplo.");
                  if (enlaceGuia) editarElemento({tipo:"bloque", id:enlaceGuia.id});
                  else mostrarVista("componentes");
                }}>2. {enlaceGuia ? "Editar enlace" : "Agregar enlace"}</button>
              <button type="button" disabled={subiendo || !!operacion} className="rounded-full border border-[var(--border-card)] px-3 py-2 font-semibold"
                onClick={() => {
                  setSeleccion(null);
                  setVistaPanel("secciones");
                  panel.cerrarPanel();
                  indicar("Revisa los textos y destinos de tus botones. Pulsa Publicar arriba para guardar y hacer pública tu página.");
                }}>3. Revisar</button>
            </div>
            <p role="status" className="mt-1 text-xs leading-5">{accion}</p>
          </>}
        </aside>
      )}
      herramientasPagina={navegacion}
      regresarContenido={() => mostrarVista("secciones")}
      rutaPaginaPublicada={rutaPublica}
      nombre={nombre}
      mostrarPasoAlta={mostrarPasoAlta}
      volver="/dashboard"
      textoEstado={operacion === "guardar" ? "Guardando…" : operacion === "publicar" ? "Publicando…"
        : hayCambios ? "Sin publicar" : publicadoEnEstaSesion ? "En línea" : "Borrador guardado"}
      operacion={operacion}
      salidaBloqueada={() => guardandoRef.current || subiendoRef.current}
      subiendoImagen={subiendo}
      hayCambios={hayCambios}
      configValida={datos.some((bloque) => bloque.tipo === "titulo" && !bloque.rol && bloque.texto.trim())}
      publicarConCambios
      publicar={publicar}
      faltaBorrador={!borradorDisponible}
      publicadoEnEstaSesion={publicadoEnEstaSesion}
      dispositivo={dispositivo}
      setDispositivo={setDispositivo}
      etiquetaPanel={seleccion?.tipo === "foto" ? bienvenida ? "Editar imagen de portada" : "Editar foto de perfil"
        : seleccion?.tipo === "fondo" ? (perfil ? "Fondo de la página" : "Editar fondo exterior")
        : seleccion?.tipo === "main" ? (perfil ? "Fondo de la página" : "Editar fondo del contenido")
        : seleccion?.tipo === "bloque" ? `Editar ${activo?.tipo === "enlace" ? activo.texto.trim() || "enlace" : activo?.tipo === "titulo" ? "título" : "texto"}`
        : vistaPanel === "componentes" ? "Agregar elemento" : vistaPanel === "diseno" ? "Diseño de página" : "Contenido"}
      estadoPreview="actualizada"
      aviso={aviso}
      cerrarAviso={() => setAviso(null)}
      panel={panel}
      opciones={
        <div className="flex h-full min-h-0 flex-col">
          {!detalle && <div className={ui.navegacion}>{navegacion}</div>}
          {detalle && <button type="button" className={ui.volver} disabled={subiendo || operacion !== null} onClick={() => mostrarVista("secciones")}>
            <ChevronLeft size={17} /> Volver al contenido
          </button>}
          <div ref={lista} className={ui.lista}>
          {vistaPanel === "secciones" && (
            <>
              <div className={ui.intro}><h2>Tu página</h2><p>Elige un elemento de la lista o tócalo en la vista previa para editarlo.</p></div>
              {[false,true].map(enlaces => (
                <section key={String(enlaces)} className={ui.grupo}>
                  <h3>{enlaces ? "Enlaces y contacto" : "Presentación"}</h3>
                  {!enlaces && (perfil || bienvenida) && <button type="button" onClick={() => editarElemento({ tipo: "foto" })}>
                    <Foto size={18} /><span>{bienvenida ? "Imagen de portada" : "Foto de perfil"}</span><ChevronRight size={16} />
                  </button>}
                  {datos.filter(b => (b.tipo === "enlace") === enlaces).map(b => {
                    const Icono = enlaces ? obtenerIconoPerfil(b.icono ?? "enlace").Icono : b.tipo === "titulo" ? Type : AlignLeft;
                    return <button key={b.id} type="button" onClick={() => editarElemento({ tipo: "bloque", id: b.id })}>
                      <Icono size={18} /><span>{b.texto.trim() || tiposBloque[b.tipo].etiqueta}
                      {enlaces && !b.url?.trim() && <small>Sin destino</small>}</span><ChevronRight size={16} />
                    </button>;
                  })}
                  {enlaces && <button type="button" className={ui.agregar} onClick={() => mostrarVista("componentes")}><Plus size={18} />Agregar elemento</button>}
                </section>
              ))}
            </>
          )}
          {vistaPanel === "componentes" && !seleccion && <div className={ui.intro}><h2>Agregar elemento</h2><p>Elige qué quieres añadir a tu página.</p></div>}
          {vistaPanel === "diseno" && <div className={ui.intro}><h2>Diseño de página</h2><p>Estos ajustes se aplican a toda la página.</p></div>}
          {(perfil || bienvenida) && vistaPanel === "diseno" && (
            <fieldset disabled={operacion !== null} className="space-y-3 rounded-xl border border-[var(--border-card)] p-3 text-sm">
              <legend className="px-1 font-semibold">Fondo animado · Plus</legend>
              {plusActivo ? (
                <>
                  <GaleriaFondos diseno={diseno} bienvenida={bienvenida} cambiar={cambiarDiseno} />
                  <p className="text-xs text-[var(--text-secondary)]">Con movimiento reducido, el fondo se muestra estático.</p>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={diseno.ocultarCredito === true}
                      onChange={(e) => cambiarDiseno({ ocultarCredito: e.target.checked || undefined })} />
                    Ocultar «Creado con Linkes.bio»
                  </label>
                </>
              ) : (
                <div className="space-y-2">
                  <p>Desbloquea el fondo animado con Perfil Plus. También podrás ocultar «Creado con Linkes.bio».</p>
                  <a className="inline-flex font-semibold underline" href="/suscripcion/perfil-plus" target="_blank" rel="noopener noreferrer">Ver Perfil Plus</a>
                </div>
              )}
            </fieldset>
          )}
          {bienvenida && vistaPanel === "diseno" && (
            <fieldset className="space-y-3" disabled={operacion !== null}>
            <label className="block text-sm font-semibold">
              Color de la plantilla
              <select className={inputClass} value={diseno.temaBienvenida ?? "verde"}
                onChange={(evento) => {
                  const valor = evento.target.value;
                  cambiarDiseno({ temaBienvenida: valor === "azul" || valor === "terracota" ? valor : undefined });
                }}>
                <option value="verde">Verde oliva</option>
                <option value="azul">Azul</option>
                <option value="terracota">Terracota</option>
              </select>
            </label>
            {!plusActivo && <ColorEditor nombre="Fondo del encabezado" valor={diseno.fondo} inicial="#071f24" cambiar={(fondo) => cambiarDiseno({ fondo })} />}
            <ColorEditor nombre="Fondo de la página" valor={diseno.fondoMain} inicial="#ffffff" cambiar={(fondoMain) => cambiarDiseno({ fondoMain })} />
            <ColorEditor nombre="Color del texto" valor={diseno.texto} inicial="#122923" cambiar={(texto) => cambiarDiseno({ texto })} />
            <label className="block text-sm font-semibold">
              Tipografía de toda la plantilla
              <select className={inputClass} value={diseno.fuenteBienvenida ?? "inter"}
                onChange={(evento) => cambiarDiseno({ fuenteBienvenida: leerFuenteBienvenida(evento.target.value) })}>
                <option value="inter">Inter (predeterminada)</option>
                <option value="serif">Georgia</option>
                <option value="verdana">Verdana</option>
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Orden de las secciones
              <select className={inputClass} value={diseno.redesPrimeroBienvenida ? "redes" : "servicios"}
                onChange={(evento) => cambiarDiseno({ redesPrimeroBienvenida: evento.target.value === "redes" || undefined })}>
                <option value="servicios">Servicios y luego redes sociales</option>
                <option value="redes">Redes sociales y luego servicios</option>
              </select>
            </label>
            <AjustesTarjetas valor={diseno.tarjetasBienvenida} cambiar={(tarjetasBienvenida) => cambiarDiseno({ tarjetasBienvenida })} />
            </fieldset>
          )}
          {bienvenida && vistaPanel === "componentes" && seleccion?.tipo === "foto" && (
            <fieldset className="space-y-3" disabled={operacion !== null || subiendo}>
              <legend className="font-semibold">Galería de portadas</legend>
              <div className="grid grid-cols-2 gap-2">
                {galeriaPlantillas.map((imagen) => (
                  <button key={imagen.id} type="button"
                    aria-pressed={!(diseno.fotoPlus) && (diseno.imagenGaleria ?? imagenBienvenida.id) === imagen.id}
                    className="overflow-hidden rounded-lg border border-[var(--border-card)] text-left aria-pressed:ring-2 aria-pressed:ring-emerald-500"
                    onClick={() => cambiarDiseno({ imagenGaleria: imagen.id, fotoPlus: undefined })}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imagen.archivo} alt="" className="aspect-[3/2] w-full object-cover" />
                    <span className="block p-2 text-xs">{imagen.nombre}</span>
                  </button>
                ))}
              </div>
              <label className="block text-sm font-semibold">
                {subiendo ? "Subiendo imagen…" : "Subir imagen propia"}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-xs"
                  onChange={(evento) => {
                    const foto = evento.currentTarget.files?.[0];
                    evento.currentTarget.value = "";
                    if (foto) setFotoParaRecortar(foto);
                  }} />
              </label>
            </fieldset>
          )}
          {perfil && vistaPanel !== "secciones" && (
            <div className="space-y-3">

              {seleccion?.tipo === "foto" && (
                <fieldset disabled={operacion !== null} className="space-y-2 rounded-xl border border-green-500 p-3">
                  <legend className="px-1 text-sm font-semibold">Foto de perfil</legend>
                  <label className="block text-sm">
                    URL directa de la imagen
                    <input type="url" maxLength={2048} className={inputClass} value={diseno.foto ?? ""}
                      placeholder="https://…"
                      onChange={(evento) => cambiarDiseno({ foto: evento.target.value, fotoPlus: undefined })} />
                  </label>
                  <p className="text-xs">Pega la dirección HTTPS de una imagen pública de tu red social.</p>
                  <label className="block text-sm">
                    {subiendo ? "Subiendo foto…" : "Subir foto o logo"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={subiendo} className={inputClass}
                      onChange={(evento) => {
                        const foto = evento.currentTarget.files?.[0];
                        evento.currentTarget.value = "";
                        if (foto) setFotoParaRecortar(foto);
                      }} />
                    <span className="mt-1 block text-xs">JPG, PNG o WebP · Hasta 2 MB</span>
                  </label>
                  {fotoCuenta && <button type="button" className="block text-sm underline" onClick={() => cambiarDiseno({ foto: fotoCuenta, fotoPlus: undefined })}>Usar mi foto de Google</button>}
                  <button type="button" className="block text-sm underline" onClick={() => cambiarDiseno({ foto: undefined, fotoPlus: undefined })}>Mostrar iniciales</button>
                </fieldset>
              )}
              {vistaPanel === "diseno" && (
                <fieldset disabled={operacion !== null} className="space-y-3 rounded-xl border border-green-500 p-3">
                  <legend className="px-1 text-sm font-semibold">Fondo de la página</legend>
                  {!plusActivo && <ColorEditor nombre="Color de toda la página" valor={diseno.fondoMain ?? diseno.fondo} inicial="#052e26"
                    cambiar={(fondo) => cambiarDiseno({ fondo, fondoMain: undefined })} />}
                  <p className="text-xs text-[var(--text-secondary)]">
                    Este color cubre toda la página, incluidos los bordes y el centro.
                  </p>
                  <ColorEditor nombre="Color del texto" valor={diseno.texto} inicial="#ffffff" cambiar={(texto) => cambiarDiseno({ texto })} />
                </fieldset>
              )}
            </div>
          )}
          {vistaPanel === "componentes" && datos.map((bloque, indice) => {
            const seleccionado = seleccion?.tipo === "bloque" && seleccion.id === bloque.id;
            if (!seleccionado) return null;
            return (
            <fieldset key={bloque.id} disabled={operacion !== null}
              className={ui.ficha}>
              <legend className="px-1 text-sm font-semibold">{bloque.rol === "marca" ? "Nombre debajo de la foto" : bloque.tipo === "enlace" && bloque.texto ? `Editar ${bloque.texto}` : tiposBloque[bloque.tipo].etiqueta}</legend>
              <label className="block text-sm">
                {bloque.tipo === "enlace" ? "Texto del botón" : "Texto"}
                <textarea
                  rows={bloque.tipo === "texto" ? 3 : 1}
                  className={inputClass}
                  value={bloque.texto}
                  maxLength={tiposBloque[bloque.tipo].maximo}
                  onChange={(evento) => actualizar(indice, { texto: evento.target.value })}
                />
              </label>
              {bienvenida && <details className={ui.acordeon}><summary><Type size={17} /> Tipografía</summary>{(bloque.id === datos.find((item) => item.tipo === "titulo" && !item.rol)?.id
                ? <AjustesTituloBienvenida valor={diseno.tituloBienvenida}
                    cambiar={(tituloBienvenida) => cambiarDiseno({ tituloBienvenida })} />
                : <AjustesTituloBienvenida valor={bloque.tipografiaBienvenida} secundario tamanoBase={bloque.rol === "marca" ? 24 : bloque.rol?.startsWith("titulo-") ? 18 : 16}
                    cambiar={(tipografiaBienvenida) => actualizar(indice, { tipografiaBienvenida })} />)}</details>}
              {bienvenida && bloque.rol === "servicio" && (
                <GaleriaIconos valor={bloque.icono ?? "enlace"} solicitud={seleccion.galeria ? seleccion : undefined} elegir={(icono) => actualizar(indice, { icono })} />
              )}
              {bienvenida && bloque.rol === "servicio" && (
                <label className="block text-sm">Descripción del servicio
                  <textarea className={inputClass} rows={3} maxLength={250} value={bloque.descripcionServicio ?? ""}
                    onChange={(evento) => actualizar(indice, { descripcionServicio: evento.target.value })} />
                </label>
              )}
              {bloque.tipo === "enlace" && (
                <CampoEnlace
                  key={bloque.icono}
                  icono={bloque.icono ?? ""}
                  url={bloque.url ?? ""}
                  codigo={codigoWhatsApp}
                  opcional={perfil || bienvenida}
                  clase={inputClass}
                  cambiar={(url) => actualizar(indice, { url })}
                />
              )}
              {(perfil || bienvenida) && bloque.tipo === "enlace" && (
                <AparienciaEnlace bloque={bloque} solicitudGaleria={seleccion.galeria ? seleccion : undefined} cambiar={(cambio) => actualizar(indice, cambio)} aplicarATodos={aplicarIconos} cantidadEnlaces={datos.filter((item) => item.tipo === "enlace").length} />
              )}
              <div className={ui.orden}>
                <button type="button" disabled={destinoMovimiento(indice, -1) < 0} onClick={() => mover(indice, -1)} className="disabled:opacity-40"><ArrowUp size={15} />Subir</button>
                <button type="button" disabled={destinoMovimiento(indice, 1) < 0 || destinoMovimiento(indice, 1) >= datos.length} onClick={() => mover(indice, 1)} className="disabled:opacity-40"><ArrowDown size={15} />Bajar</button>
                <button type="button" onClick={() => {
                  if (!window.confirm("¿Quitar este elemento de la página?")) return;
                  cambiarBloques(datos.filter(item => item.id !== bloque.id));
                  mostrarVista("secciones");
                }}><Trash2 size={15} />Quitar</button>
              </div>
            </fieldset>
            );
          })}
          {vistaPanel === "componentes" && !seleccion && (perfil || bienvenida) && (
            <label className="block text-sm font-semibold">
              Agregar una red o contacto
              <select
                className={inputClass}
                value=""
                disabled={operacion !== null || datos.length >= 20}
                onChange={(evento) => {
                  const entrada = Object.entries(accesosPerfil).find(([icono]) => icono === evento.target.value);
                  if (!entrada) return;
                  const [icono, texto] = entrada;
                  agregarBloque("enlace", texto, icono, bienvenida ? "red-social" : undefined);
                }}
              >
                <option value="">Selecciona un enlace</option>
                {Object.entries(accesosPerfil).map(([icono, texto]) => (
                  <option key={icono} value={icono}>{texto}</option>
                ))}
              </select>
            </label>
          )}
          {vistaPanel === "componentes" && !seleccion && <div className={ui.nuevos}>
            {puedeAgregarServicio && !datos.some((bloque) => bloque.rol === "servicio") && datos.length + serviciosEjemploBienvenida.length <= 20 && (
              <button type="button" className="rounded-lg border border-[var(--border-card)] px-2 py-1 text-sm"
                onClick={() => cambiarBloques([...datos, ...serviciosEjemploBienvenida.map((ejemplo): BloqueSitio => ({
                  ...ejemplo, id: crypto.randomUUID(), tipo: "titulo", rol: "servicio",
                }))])}>Agregar servicios de ejemplo</button>
            )}
            {bienvenida && ([
              ["titulo-servicios", "Nuestros servicios", "+ Título de servicios"],
              ["titulo-redes", "Nuestras redes sociales", "+ Título de redes"],
            ] as const).map(([rol, texto, etiqueta]) => !datos.some((bloque) => bloque.rol === rol) && (
              <button key={rol} type="button" disabled={operacion !== null || datos.length >= 20}
                className="rounded-lg border border-[var(--border-card)] px-2 py-1 text-sm disabled:opacity-40"
                onClick={() => agregarBloque("titulo", texto, undefined, rol)}>{etiqueta}</button>
            ))}
            {bienvenida && <button type="button" disabled={!puedeAgregarServicio}
              className="rounded-lg border border-[var(--border-card)] px-2 py-1 text-sm disabled:opacity-40"
              onClick={agregarServicio}>+ Servicio</button>}
            {(Object.keys(tiposBloque) as TipoBloque[]).map((tipo) => (
              <button key={tipo} type="button" disabled={operacion !== null || datos.length >= 20}
                className="rounded-lg border border-[var(--border-card)] px-2 py-1 text-sm disabled:opacity-40"
                onClick={() => agregarBloque(tipo)}>
                + {tiposBloque[tipo].etiqueta}
              </button>
            ))}
          </div>}
          </div>
        </div>
      }
      vistaPrevia={
        <div className={ui.escena}>
          <div className={ui.ayuda}><Pencil size={14} aria-hidden="true" /> Toca un elemento para editarlo</div>
          <div ref={lienzo} className={ui.visor}>
          <section className={`mx-auto flex min-h-full flex-col overflow-hidden rounded-2xl bg-white text-gray-900 ${dispositivo === "movil" ? "max-w-sm" : ""}`}>
            <BloquesPagina bloques={datos} perfil={perfil} diseno={vistaDiseno} plusActivo={plusActivo} onEditar={editarElemento} onAgregarServicio={puedeAgregarServicio ? agregarServicio : undefined} onEditarNombre={bienvenida ? editarNombreBienvenida : undefined} vistaPrevia />
          </section>
          </div>
        </div>
      }
    />
    </div>
    {fotoParaRecortar && (
      <RecortarFoto archivo={fotoParaRecortar} cerrar={() => setFotoParaRecortar(undefined)}
        confirmar={(foto) => {
          setFotoParaRecortar(undefined);
          void subirFoto(foto);
        }} />
    )}
    </>
  );
}

function CampoEnlace({ icono, url, codigo, opcional, clase, cambiar }: {
  icono: string;
  url: string;
  codigo: string;
  opcional: boolean;
  clase: string;
  cambiar: (url: string) => void;
}) {
  const [entrada, setEntrada] = useState<string | null>(null);
  const whatsapp = icono === "whatsapp";
  const red = prefijoRed(icono);
  const inteligente = whatsapp || Boolean(red);
  const valor = entrada ?? mostrarEnlace(url, icono, codigo);
  const titulo = whatsapp ? "Número de WhatsApp" : red ? "Usuario o enlace" : "Dirección HTTPS";

  return (
    <label className="block text-sm">
      {titulo}{opcional && " (opcional)"}
      {whatsapp && codigo && !valor.startsWith("+") && (
        <span className="mt-1 block text-xs text-[var(--text-secondary)]">
          Código de tu país +{codigo}
        </span>
      )}
      <input
        className={clase}
        type={inteligente ? "text" : "url"}
        inputMode={whatsapp ? "tel" : "url"}
        autoCapitalize="none"
        spellCheck={false}
        maxLength={2048}
        placeholder={whatsapp ? (codigo ? "Número con código de área" : "+ Código de país y número") : red ? "@tuusuario o pega tu enlace" : "https://ejemplo.com/tu-enlace"}
        value={valor}
        onChange={(evento) => {
          const texto = evento.target.value;
          if (inteligente) setEntrada(texto);
          cambiar(inteligente ? completarEnlace(texto, icono, codigo, url) : texto);
        }}
        onPaste={(evento) => {
          if (!inteligente) return;
          const texto = evento.clipboardData.getData("text");
          const destino = completarEnlace(texto, icono, codigo);
          if (!enlaceHttps(destino)) return;
          evento.preventDefault();
          cambiar(destino);
          setEntrada(null);
        }}
        onBlur={() => setEntrada(null)}
      />
    </label>
  );
}

function AjustesTituloBienvenida({ valor = {}, cambiar, secundario = false, tamanoBase = 42 }: {
  secundario?: boolean;
  tamanoBase?: number;
  valor?: DisenoTituloBienvenida;
  cambiar: (valor: DisenoTituloBienvenida) => void;
}) {
  return (
    <fieldset className="min-w-0 space-y-3 border-t border-[var(--border-card)] pt-3 text-sm [&_select]:max-w-full">
      <legend className="font-semibold">{secundario ? "Tipografía del bloque" : "Apariencia del título"}</legend>
      <ColorEditor nombre={secundario ? "Color del bloque" : "Color del título"} valor={valor.color} inicial={secundario ? "#122923" : "#c3ee86"} cambiar={(color) => cambiar({ ...valor, color })} />
      <label className="flex flex-wrap items-center justify-between gap-2">Tipografía
        <select value={valor.fuente ?? "inter"} onChange={(evento) => {
          const fuente = evento.target.value;
          cambiar({ ...valor, fuente: fuente === "serif" || fuente === "verdana" ? fuente : undefined });
        }}>
          <option value="inter">Usar tipografía de la plantilla</option>
          <option value="serif">Georgia</option>
          <option value="verdana">Verdana</option>
        </select>
      </label>
      <label className="block">Tamaño en escritorio · {valor.tamano ?? tamanoBase} px
        <input type="range" className="block w-full" min={12} max={88} value={valor.tamano ?? tamanoBase}
          onChange={(evento) => cambiar({ ...valor, tamano: evento.target.valueAsNumber })} />
      </label>
      <label className="block">Tamaño en móvil · {valor.tamanoMovil ?? (secundario ? tamanoBase : 24)} px
        <input type="range" className="block w-full" min={12} max={46} value={valor.tamanoMovil ?? (secundario ? tamanoBase : 24)}
          onChange={(evento) => cambiar({ ...valor, tamanoMovil: evento.target.valueAsNumber })} />
      </label>
      <label className="flex items-center justify-between gap-2">Grosor
        <select value={valor.peso ?? 900} onChange={(evento) => cambiar({ ...valor, peso: Number(evento.target.value) as DisenoTituloBienvenida["peso"] })}>
          <option value={500}>Medio</option><option value={700}>Negrita</option><option value={900}>Extra grueso</option>
        </select>
      </label>
      <label className="flex items-center justify-between gap-2">Espacio entre letras
        <select value={valor.espaciado ?? "cerrado"} onChange={(evento) => cambiar({ ...valor, espaciado: evento.target.value as DisenoTituloBienvenida["espaciado"] })}>
          <option value="cerrado">Cerrado</option><option value="normal">Normal</option><option value="amplio">Amplio</option>
        </select>
      </label>
      <label className="flex flex-wrap items-center justify-between gap-2">Alineación
        <select value={valor.alineacion ?? (secundario ? "" : "centro")} onChange={(evento) => cambiar({ ...valor, alineacion: (evento.target.value || undefined) as DisenoTituloBienvenida["alineacion"] })}>
          {secundario && <option value="">Según el diseño</option>}
          <option value="izquierda">Izquierda</option><option value="centro">Centro</option><option value="derecha">Derecha</option>
        </select>
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={valor.mayusculas ?? !secundario}
          onChange={(evento) => cambiar({ ...valor, mayusculas: evento.target.checked })} /> Usar mayúsculas
      </label>
      <button type="button" className="underline" onClick={() => cambiar({})}>Restaurar estilo</button>
    </fieldset>
  );
}

function AjustesTarjetas({ valor = {}, cambiar }: {
  valor?: DisenoTarjetasBienvenida;
  cambiar: (valor: DisenoTarjetasBienvenida) => void;
}) {
  const opciones = [
    { clave: "tamano", etiqueta: "Tamaño de las tarjetas", pares: [["compacto", "Compacto"], ["normal", "Normal"], ["amplio", "Amplio"]] },
    { clave: "espacio", etiqueta: "Espacio entre tarjetas", pares: [["corto", "Corto"], ["normal", "Normal"], ["amplio", "Amplio"]] },
    { clave: "estilo", etiqueta: "Estilo de las tarjetas", pares: [["borde", "Con borde"], ["elevada", "Con sombra"], ["plana", "Sin borde"]] },
  ] as const;
  return (
    <fieldset className="space-y-3 border-t border-[var(--border-card)] pt-3">
      <legend className="text-sm font-semibold">Tarjetas de servicios</legend>
      <ColorEditor nombre="Fondo de las tarjetas" valor={valor.fondo} inicial="#ffffff" cambiar={(fondo) => cambiar({ ...valor, fondo })} />
      <ColorEditor nombre="Texto de las tarjetas" valor={valor.texto} inicial="#122923" cambiar={(texto) => cambiar({ ...valor, texto })} />
      <ColorEditor nombre="Fondo de los iconos" valor={valor.icono} inicial="#163d2b" cambiar={(icono) => cambiar({ ...valor, icono })} />
      {opciones.map(({ clave, etiqueta, pares }) => (
        <label key={clave} className="flex flex-wrap items-center justify-between gap-2 text-sm">
          {etiqueta}
          <select value={valor[clave] ?? (clave === "estilo" ? "borde" : "normal")}
            onChange={(evento) => cambiar({ ...valor, [clave]: evento.target.value })}>
            {pares.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select>
        </label>
      ))}
    </fieldset>
  );
}

function ColorEditor({ nombre, valor, inicial, cambiar }: {
  nombre: string;
  valor?: string;
  inicial: string;
  cambiar: (color?: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label className="flex items-center gap-2">
        <input type="color" value={valor ?? inicial} onChange={(evento) => cambiar(evento.target.value)} />
        {nombre}
      </label>
      {valor && <button type="button" className="underline" onClick={() => cambiar()}>Restaurar</button>}
    </div>
  );
}

function AparienciaEnlace({ bloque, solicitudGaleria, cambiar, aplicarATodos, cantidadEnlaces }: {
  bloque: BloqueSitio;
  solicitudGaleria?: object;
  aplicarATodos: (diseno: DisenoEnlace) => void;
  cantidadEnlaces: number;
  cambiar: (cambio: Partial<BloqueSitio>) => void;
}) {
  const diseno = bloque.disenoEnlace ?? {};
  function ajustar(cambio: DisenoEnlace) {
    cambiar({ disenoEnlace: { ...diseno, ...cambio } });
  }

  return (
    <div className={ui.aspecto}>
      <details className={ui.acordeon}>
        <summary><Shapes size={17} />Estilo del botón</summary>
        <div className="space-y-3">
      <label className="flex flex-wrap items-center justify-between gap-2">
        Forma
        <select value={diseno.forma ?? "suave"} onChange={(evento) => ajustar({ forma: evento.target.value as DisenoEnlace["forma"] })}>
          <option value="cuadrado">Cuadrado</option>
          <option value="suave">Esquinas suaves</option>
          <option value="redondo">Redondeado</option>
        </select>
      </label>
      <label className="flex flex-wrap items-center justify-between gap-2">
        Acabado
        <select value={diseno.acabado ?? "cristal"} onChange={(evento) => ajustar({ acabado: evento.target.value as DisenoEnlace["acabado"] })}>
          <option value="cristal">Cristal</option>
          <option value="solido">Sólido</option>
          <option value="contorno">Contorno</option>
          <option value="degradado">Degradado</option>
        </select>
      </label>
      <ColorEditor nombre="Color del botón" valor={diseno.color} inicial="#167052" cambiar={(color) => ajustar({ color })} />
      <ColorEditor nombre="Color del texto" valor={diseno.colorTexto} inicial="#ffffff" cambiar={(colorTexto) => ajustar({ colorTexto })} />
        </div>
      </details>
      <details className={ui.acordeon} open={solicitudGaleria ? true : undefined}>
        <summary><Smile size={17} />Icono del enlace</summary>
        <div className="space-y-3">
        <GaleriaIconos valor={bloque.icono} solicitud={solicitudGaleria} elegir={(icono) => cambiar({ icono })} />
        <label className="flex flex-wrap items-center justify-between gap-2">
          Forma del fondo del icono
          <select value={diseno.formaIcono ?? ""} onChange={(evento) => {
            const formaIcono = evento.target.value as DisenoEnlace["formaIcono"] | "";
            ajustar(formaIcono ? { formaIcono } : { formaIcono: undefined, fondoIcono: undefined });
          }}>
            <option value="">Sin fondo</option>
            <option value="redondo">Redondo</option>
            <option value="cuadrado">Cuadrado</option>
            <option value="suave">Semirredondo</option>
          </select>
        </label>
        {diseno.formaIcono && <ColorEditor nombre="Color del fondo del icono" valor={diseno.fondoIcono} inicial="#167052" cambiar={(fondoIcono) => ajustar({ fondoIcono })} />}
        <ColorEditor nombre="Color del icono" valor={diseno.colorIcono} inicial="#ffffff" cambiar={(colorIcono) => ajustar({ colorIcono })} />
        {cantidadEnlaces > 1 && (
          <button type="button" onClick={() => aplicarATodos(diseno)} className="w-full rounded-lg border border-green-500 px-3 py-2 font-semibold hover:bg-green-500/10">
            Aplicar estilo a todos los iconos
          </button>
        )}
        </div>
      </details>
    </div>
  );
}
