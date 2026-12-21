"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, ExternalLink, ChevronDown, ChevronLeft, ChevronUp, Link2, Loader2, Monitor, MousePointer2, Save, Settings2, Smartphone, Upload, X } from "lucide-react";

export function usePanelEditor(subiendoImagenRef: { current: boolean }) {
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [panelAmpliado, setPanelAmpliado] = useState(false);
  const [alturaArrastre, setAlturaArrastre] = useState<number | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const gestoRef = useRef<{
    pointerId: number;
    inicioY: number;
    inicioAltura: number;
    altura: number;
    movido: boolean;
  } | null>(null);
  const omitirClickRef = useRef(false);
  const limitesPanel = () => {
    const pantalla = window.visualViewport?.height ?? window.innerHeight;
    return {
      minimo: 64 + Math.max(0, window.innerHeight - document.documentElement.clientHeight),
      medio: Math.max(180, pantalla * 0.52),
      maximo: Math.max(200, pantalla * 0.68),
    };
  };
  const iniciarArrastre = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (subiendoImagenRef.current || event.button !== 0) return;
    const altura = panelRef.current?.getBoundingClientRect().height ?? 64;
    gestoRef.current = {
      pointerId: event.pointerId,
      inicioY: event.clientY,
      inicioAltura: altura,
      altura,
      movido: false,
    };
    omitirClickRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    setArrastrando(true);
    setAlturaArrastre(altura);
  };
  const moverPanel = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const gesto = gestoRef.current;
    if (!gesto || gesto.pointerId !== event.pointerId) return;
    const desplazamiento = gesto.inicioY - event.clientY;
    if (Math.abs(desplazamiento) > 5) gesto.movido = true;
    const { minimo, maximo } = limitesPanel();
    gesto.altura = Math.min(maximo, Math.max(minimo, gesto.inicioAltura + desplazamiento));
    setAlturaArrastre(gesto.altura);
  };
  const terminarArrastre = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const gesto = gestoRef.current;
    if (!gesto || gesto.pointerId !== event.pointerId) return;
    gestoRef.current = null;
    setArrastrando(false);
    setAlturaArrastre(null);
    omitirClickRef.current = gesto.movido;
    if (gesto.movido) {
      const { minimo, medio, maximo } = limitesPanel();
      const destino = [minimo, medio, maximo].reduce((mejor, altura) =>
        Math.abs(altura - gesto.altura) < Math.abs(mejor - gesto.altura) ? altura : mejor,
      );
      setPanelAbierto(destino !== minimo);
      setPanelAmpliado(destino === maximo);
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };
  useEffect(() => {
    if (!panelAbierto) return;
    const cerrarConEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]") || subiendoImagenRef.current) {
        return;
      }
      setPanelAbierto(false);
    };
    window.addEventListener("keydown", cerrarConEscape);
    return () => {
      window.removeEventListener("keydown", cerrarConEscape);
    };
  }, [panelAbierto]);
  const cerrarPanel = () => {
    if (subiendoImagenRef.current) return;
    setPanelAbierto(false);
  };
  const alternarPanel = () => {
    if (subiendoImagenRef.current) return;
    setPanelAmpliado(false);
    setPanelAbierto((actual) => !actual);
  };
  function abrirPanel() {
    setPanelAmpliado(false);
    setPanelAbierto(true);
  }

  return {
    panelAbierto, panelAmpliado, alturaArrastre, arrastrando, panelRef,
    omitirClickRef, iniciarArrastre, moverPanel, terminarArrastre,
    cerrarPanel, alternarPanel, abrirPanel, setPanelAbierto, setPanelAmpliado,
  };
}

type Dispositivo = "escritorio" | "movil";

type SitioPublicado = {
  ruta: string;
  tipo: "pagina" | "tienda";
};

export type AvisoEditor = {
  tipo: "exito" | "error";
  texto: string;
  sitioPublicado?: SitioPublicado;
};

function enlaceParaCopiar(ruta: string): string {
  const url = new URL(ruta, window.location.origin);
  return url.pathname === "/" && !url.search && !url.hash ? url.origin : url.href;
}

function AccionesPublicacion({ ruta, tipo }: SitioPublicado) {
  const [mensaje, setMensaje] = useState("");
  const claseSecundaria =
    "inline-flex items-center rounded-lg border border-[var(--border-card)] px-3 py-2 text-sm font-semibold hover:bg-[var(--bg-card-hover)]";

  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(enlaceParaCopiar(ruta));
      setMensaje("Enlace copiado.");
    } catch {
      setMensaje("Abre el sitio y copia la dirección desde el navegador.");
    }
  }

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={ruta}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center rounded-lg bg-[var(--color-primary)] px-3 py-2 text-sm font-semibold text-[var(--color-text-inverse)] hover:bg-[var(--color-primary-hover)]"
        >
          {tipo === "pagina" ? "Ver mi página" : "Ver mi tienda"}
        </a>
        <button type="button" onClick={() => void copiarEnlace()} className={claseSecundaria}>
          Copiar enlace
        </button>
        <Link href="/dashboard/qr" className={claseSecundaria}>
          Configurar enlace
        </Link>
        <Link href="/dashboard" className={claseSecundaria}>
          Ir al dashboard
        </Link>
      </div>
      <p role="status" className="text-sm text-[var(--text-secondary)] empty:m-0 [&:not(:empty)]:mt-2">
        {mensaje}
      </p>
    </>
  );
}

type Props = {
  guiaInicial?: ReactNode;
  herramientasPagina?: ReactNode;
  regresarContenido?: () => void;
  nombre: string;
  mostrarPasoAlta?: boolean;
  rutaPaginaPublicada?: string;
  volver: string;
  textoEstado: string;
  operacion: "guardar" | "publicar" | null;
  subiendoImagen?: boolean;
  salidaBloqueada: () => boolean;
  hayCambios: boolean;
  configValida: boolean;
  guardarBorrador?: () => Promise<void>;
  publicar?: () => Promise<void>;
  faltaBorrador?: boolean;
  publicadoEnEstaSesion?: boolean;
  publicarConCambios?: boolean;
  dispositivo: Dispositivo;
  setDispositivo: (valor: Dispositivo) => void;
  seleccion?: { activa: boolean; alternar: () => void; volver?: () => void };
  etiquetaPanel: string;
  estadoPreview: "actualizada" | "actualizando" | "error";
  aviso: AvisoEditor | null;
  cerrarAviso: () => void;
  panel: ReturnType<typeof usePanelEditor>;
  opciones: ReactNode;
  vistaPrevia: ReactNode;
};

export default function EditorSitio({
  guiaInicial, herramientasPagina, regresarContenido, nombre, mostrarPasoAlta = false, volver, textoEstado, operacion, subiendoImagen = false,
  salidaBloqueada, hayCambios, configValida, guardarBorrador, publicar, faltaBorrador = false,
  publicadoEnEstaSesion = false, publicarConCambios = false, dispositivo, setDispositivo, seleccion,
  etiquetaPanel, estadoPreview, aviso, cerrarAviso, panel, opciones, vistaPrevia, rutaPaginaPublicada,
}: Props) {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const fuera = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(false);
    };
    const tecla = (event: KeyboardEvent) => { if (event.key === "Escape") setMenu(false); };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [menu]);
  const [avisoEnlace, setAvisoEnlace] = useState<{ texto: string; error: boolean } | null>(null);

  useEffect(() => {
    if (!avisoEnlace) return;
    const temporizador = window.setTimeout(() => setAvisoEnlace(null), 4500);
    return () => window.clearTimeout(temporizador);
  }, [avisoEnlace]);

  async function copiarEnlacePagina() {
    if (!rutaPaginaPublicada) return;
    try {
      await navigator.clipboard.writeText(enlaceParaCopiar(rutaPaginaPublicada));
      setAvisoEnlace({ texto: "Enlace copiado.", error: false });
    } catch {
      setAvisoEnlace({ texto: "Abre tu página y copia la dirección desde el navegador.", error: true });
    }
  }

  const bloqueado = operacion !== null || subiendoImagen;
  const {
    panelAbierto, panelAmpliado, alturaArrastre, arrastrando, panelRef,
    omitirClickRef, iniciarArrastre, moverPanel, terminarArrastre, alternarPanel,
    cerrarPanel, setPanelAbierto, setPanelAmpliado,
  } = panel;
  useEffect(() => {
    if (!hayCambios && !bloqueado) return;
    const antesDeSalir = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", antesDeSalir);
    return () => {
      window.removeEventListener("beforeunload", antesDeSalir);
    };
  }, [hayCambios, bloqueado]);
  const claseControl =
    "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs lg:min-h-10 lg:gap-2 lg:px-3 lg:py-2 lg:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50";
  const accionesEnlace = (<>
            <a href="/dashboard/qr" target="_blank" rel="noopener noreferrer"
              aria-label="Configurar enlace" title="Configurar enlace"
              className={`${claseControl} border-[var(--border-card)] hover:bg-[var(--bg-card-hover)]`}>
              <Link2 size={17} aria-hidden="true" />
              <span className={herramientasPagina ? "inline" : "hidden xl:inline"}>Configurar enlace</span>
            </a>
            {rutaPaginaPublicada && (
              <>
              <a href={rutaPaginaPublicada} target="_blank" rel="noopener noreferrer"
                aria-label="Ver mi página" title="Ver mi página"
                className={`${claseControl} border-[var(--border-card)] hover:bg-[var(--bg-card-hover)]`}>
                <ExternalLink size={17} aria-hidden="true" />
                <span className={herramientasPagina ? "inline" : "hidden xl:inline"}>Ver mi página</span>
              </a>
              <button type="button" onClick={() => void copiarEnlacePagina()}
                aria-label="Copiar enlace" title="Copiar enlace"
                className={`${claseControl} border-[var(--border-card)] hover:bg-[var(--bg-card-hover)]`}>
                <Copy size={17} aria-hidden="true" />
                <span className={herramientasPagina ? "inline" : "hidden xl:inline"}>Copiar enlace</span>
              </button>
              </>
            )}
  </>);
  return (
    <div className="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Barra superior fija */}
      <header className="z-20 shrink-0 border-b border-[var(--border-card)] bg-[var(--bg-secondary)]">
        <div className="grid grid-cols-1 items-center gap-1.5 px-2 py-1.5 sm:px-3 lg:flex lg:gap-5 lg:px-4 lg:py-2.5">
          <div className="order-1 flex min-w-0 items-center gap-2 lg:w-44 lg:flex-none">
            <Link
              href={volver}
              aria-label="Volver"
              aria-disabled={bloqueado}
              title={
                subiendoImagen
                  ? "Espera a que termine la subida"
                  : "Volver"
              }
              onClick={(event) => {
                if (
                  salidaBloqueada()
                ) {
                  event.preventDefault();
                  return;
                }
                if (
                  hayCambios &&
                  !window.confirm(
                    "Tienes cambios sin guardar. ¿Quieres salir del editor?",
                  )
                ) {
                  event.preventDefault();
                }
              }}
              className={`${claseControl} shrink-0 border-[var(--border-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)] ${
                bloqueado ? "cursor-not-allowed opacity-50" : ""
              }`}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              {mostrarPasoAlta && (
                <p className="text-xs font-semibold text-[var(--text-secondary)]">Paso 3 de 3</p>
              )}
              <h1 className="truncate text-sm font-bold">
                {nombre}
              </h1>
              <p
                role="status"
                className="truncate text-xs text-[var(--text-secondary)]"
                title={textoEstado}
              >
                {textoEstado}
              </p>
            </div>
          </div>
          <div data-acciones="" className="order-2 flex min-w-0 flex-wrap items-center justify-end gap-1.5 lg:order-3 lg:flex-nowrap lg:gap-3">
            {herramientasPagina ? (
              <div ref={menuRef} className="relative">
                <button type="button" aria-label="Enlaces de la página" title="Enlaces de la página"
                  className={`${claseControl} border-[var(--border-card)]`} aria-expanded={menu}
                  onClick={() => setMenu(!menu)}>
                  <Link2 size={18} /><span className="hidden lg:inline">Enlaces</span><ChevronDown className="hidden lg:block" size={14} />
                </button>
                {menu && <div data-menu-enlaces="" onClick={() => setMenu(false)}>
                  {accionesEnlace}
                </div>}
              </div>
            ) : accionesEnlace}
            {guardarBorrador && (
            <button
              type="button"
              aria-label="Guardar borrador"
              disabled={bloqueado || !hayCambios || !configValida}
              title={
                subiendoImagen
                  ? "Espera a que termine la subida de la imagen"
                  : "Guardar los cambios del borrador"
              }
              onClick={() => void guardarBorrador()}
              className={`${claseControl} border-[var(--border-card)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]`}
            >
              {operacion === "guardar" ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Save size={17} aria-hidden="true" />
              )}
              <span className="sm:hidden">
                {operacion === "guardar" ? "Guardando..." : "Guardar"}
              </span>
              <span className="hidden sm:inline">
                {operacion === "guardar"
                  ? "Guardando..."
                  : "Guardar"}
              </span>
            </button>
            )}
            {publicar && (
            <button
              type="button"
              disabled={
                bloqueado ||
                (!publicarConCambios && (hayCambios || faltaBorrador)) ||
                !configValida ||
                (publicadoEnEstaSesion && !hayCambios)
              }
              title={
                subiendoImagen
                  ? "Espera a que termine la subida de la imagen"
                  : hayCambios || faltaBorrador
                    ? publicarConCambios ? "Guardar cambios y publicar" : "Guarda el borrador antes de publicar"
                    : "Publicar el borrador guardado"
              }
              onClick={() => void publicar()}
              className={`${claseControl} border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-text-inverse)] hover:bg-[var(--color-primary-hover)]`}
            >
              {operacion === "publicar" || (publicarConCambios && operacion === "guardar") ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Upload size={17} aria-hidden="true" />
              )}
              {publicarConCambios && operacion === "guardar" ? "Guardando…" : operacion === "publicar"
                ? "Publicando…"
                : publicadoEnEstaSesion && !hayCambios
                  ? "Publicado"
                  : "Publicar"}
            </button>
            )}
          </div>
          <div className="order-3 flex min-w-0 items-center justify-center gap-2 lg:order-2 lg:ml-auto lg:shrink-0 lg:justify-end">
          <button
            type="button"
            aria-controls="editor-panel-configuracion"
            aria-expanded={panelAbierto}
            disabled={subiendoImagen}
            onClick={alternarPanel}
            className={`${claseControl} border-[var(--border-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] lg:hidden`}
          >
            <Settings2 size={17} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{panelAbierto ? "Ocultar opciones" : "Personalizar"}</span>
          </button>
          <div className="flex items-center gap-1.5 lg:gap-3">
            <div
              role="group"
              aria-label="Tamaño de la vista previa"
              className="flex gap-1"
            >
              {(
                [
                  {
                    valor: "escritorio",
                    nombre: "Escritorio",
                    Icono: Monitor,
                  },
                  {
                    valor: "movil",
                    nombre: "Móvil",
                    Icono: Smartphone,
                  },
                ] as const
              ).map(({ valor, nombre, Icono }) => (
                <button
                  key={valor}
                  type="button"
                  aria-label={`Vista de ${nombre}`}
                  aria-pressed={dispositivo === valor}
                  title={nombre}
                  onClick={() => setDispositivo(valor)}
                  className={`${claseControl} ${
                    dispositivo === valor
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-text-inverse)]"
                      : "border-[var(--border-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]"
                  }`}
                >
                  <Icono size={18} aria-hidden="true" />
                </button>
              ))}
            </div>
            {seleccion && (
            <button
              type="button"
              aria-label="Seleccionar secciones desde la vista previa"
              aria-pressed={seleccion.activa}
              disabled={subiendoImagen}
              onClick={seleccion.alternar}
              title="Seleccionar secciones desde la vista previa"
              className={`${claseControl} ${
                seleccion.activa
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-text-inverse)]"
                  : "border-[var(--border-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]"
              }`}
            >
              <MousePointer2 size={17} aria-hidden="true" />
              <span className="sr-only">Seleccionar</span>
            </button>
            )}
          </div>
            <p role="status" className="sr-only" title="Estado de la vista previa">
              {estadoPreview === "actualizada" ? "Vista previa actualizada" : estadoPreview === "error" ? "Error en vista previa" : "Actualizando vista previa…"}
            </p>
            <span role="status" className="hidden">
              {estadoPreview === "actualizada" ? "Vista previa actualizada" : estadoPreview === "error" ? "Error en vista previa" : "Actualizando vista previa"}
            </span>
          </div>
        </div>
      </header>
      {guiaInicial}
      {(avisoEnlace || aviso?.sitioPublicado?.tipo === "pagina") && (
        <div className="absolute right-3 top-24 z-30 flex max-w-[min(24rem,calc(100%-1.5rem))] items-start gap-3 rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] px-4 py-3 shadow-lg lg:top-16">
          <div>
            <p role={avisoEnlace?.error ? "alert" : "status"} className="text-sm font-medium">{avisoEnlace?.texto ?? aviso?.texto}</p>
            {!avisoEnlace && <Link href="/dashboard/qr" className="mt-1 inline-block text-sm underline">Configurar enlace</Link>}
          </div>
          <button type="button" aria-label="Cerrar mensaje" className="shrink-0 rounded focus-visible:outline-2"
            onClick={() => { if (avisoEnlace) setAvisoEnlace(null); else cerrarAviso(); }}>
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      )}
      {aviso && aviso.sitioPublicado?.tipo !== "pagina" && (
        <div
          className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border-card)] bg-[var(--bg-card)] px-4 py-3"
        >
          <div className="min-w-0">
            <p
              role={aviso.tipo === "error" ? "alert" : "status"}
              className={`text-sm ${aviso.tipo === "error" ? "text-[var(--color-danger)]" : "text-[var(--text-primary)]"}`}
            >
              {aviso.texto}
            </p>
            {aviso.sitioPublicado && (
              <AccionesPublicacion {...aviso.sitioPublicado} />
            )}
          </div>
          <button
            type="button"
            aria-label="Cerrar mensaje"
            onClick={() => cerrarAviso()}
            className="shrink-0 rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      )}
      <div data-espacio="" className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {/* El panel móvil permanece asomado; escritorio mantiene el sidebar. */}
        <div
          ref={panelRef}
          id="editor-panel-configuracion"
          role="region"
          aria-label="Opciones de personalización"
          style={{
            "--panel-altura": alturaArrastre !== null
              ? `${alturaArrastre}px`
              : panelAbierto
                ? panelAmpliado ? "68dvh" : "52dvh"
                : "calc(64px + env(safe-area-inset-bottom, 0px))",
          } as CSSProperties}
          className={`fixed inset-x-0 bottom-0 z-[100] flex h-[var(--panel-altura)] w-full min-h-0 flex-col overflow-hidden rounded-t-2xl border-t border-[var(--border-card)] bg-[var(--bg-secondary)] shadow-[0_-8px_30px_rgba(0,0,0,0.15)] lg:static lg:z-auto lg:h-full lg:w-80 lg:shrink-0 lg:rounded-none lg:border-t-0 lg:shadow-none ${arrastrando ? "" : "transition-[height] duration-200 ease-out motion-reduce:transition-none"}`}
        >
          {herramientasPagina && !panelAbierto && !arrastrando && (
            <div className="shrink-0 lg:hidden">{herramientasPagina}</div>
          )}
          <div data-tirador="" data-cerrado={Boolean(herramientasPagina && !panelAbierto && !arrastrando)} className="flex h-16 shrink-0 items-center gap-1 border-b border-[var(--border-card)] px-2 lg:hidden">
            <button
              type="button"
              aria-label="Volver a todas las secciones"
              disabled={(!seleccion?.volver && !regresarContenido) || subiendoImagen || operacion !== null}
              onClick={regresarContenido ?? seleccion?.volver}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
            >
              <ChevronLeft size={19} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-controls="editor-contenido-opciones"
              aria-expanded={panelAbierto}
              aria-label="Arrastra para subir o bajar las opciones, o pulsa para abrirlas"
              disabled={subiendoImagen}
              onPointerDown={iniciarArrastre}
              onPointerMove={moverPanel}
              onPointerUp={terminarArrastre}
              onPointerCancel={terminarArrastre}
              onClick={() => {
                if (omitirClickRef.current) {
                  omitirClickRef.current = false;
                  return;
                }
                alternarPanel();
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setPanelAbierto(true);
                  setPanelAmpliado(panelAbierto);
                } else if (event.key === "ArrowDown") {
                  event.preventDefault();
                  if (panelAmpliado) setPanelAmpliado(false);
                  else cerrarPanel();
                }
              }}
              className="flex h-full min-w-0 flex-1 touch-none select-none flex-col items-center justify-center gap-2 rounded-xl cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50"
            >
              <span aria-hidden="true" className="h-1 w-11 rounded-full bg-[var(--text-secondary)] opacity-40" />
              <span className="max-w-full truncate text-xs font-semibold">
                {etiquetaPanel}
              </span>
            </button>
            <button
              type="button"
              disabled={subiendoImagen}
              onClick={alternarPanel}
              aria-label={panelAbierto ? herramientasPagina ? "Listo, volver a la vista previa" : "Bajar opciones y ver el sitio" : "Subir opciones"}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
            >
              {herramientasPagina && panelAbierto ? <span className="text-sm font-bold text-[var(--color-primary)]">Listo</span> : panelAbierto ? <ChevronDown size={19} aria-hidden="true" /> : <ChevronUp size={19} aria-hidden="true" />}
            </button>
          </div>
          <div
            id="editor-contenido-opciones"
            className={`min-h-0 flex-1 overflow-hidden pb-[env(safe-area-inset-bottom,0px)] [&>aside>div:first-child]:hidden lg:[&>aside>div:first-child]:block lg:pb-0 ${!panelAbierto && !arrastrando ? "invisible lg:visible" : ""}`}
          >
            {opciones}
          </div>
        </div>
        {/* Vista previa: mantiene su tamaño al abrir las opciones */}
        <div className="min-h-0 min-w-0 flex-1 overflow-hidden pb-[calc(64px+env(safe-area-inset-bottom,0px))] lg:pb-0">
          {vistaPrevia}
        </div>
      </div>
    </div>
  );
}
