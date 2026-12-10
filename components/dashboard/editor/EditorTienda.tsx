"use client";
import { urlPublica } from "@/lib/sitios/direccion-publica";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import EditorSitio, { usePanelEditor, type AvisoEditor } from "./EditorSitio";
import EditorSidebar from "@/components/dashboard/editor/EditorSidebar";
import EditorPreview, { type EstadoVistaPrevia } from "@/components/dashboard/editor/EditorPreview";
import {
  VERSION_CONFIG,
  SECCIONES_EDITOR,
  normalizarConfig,
  validarConfig,
} from "@/lib/tienda-diseno/config";
import type {
  ConfigDiseno,
  DatosRenderTienda,
  SeccionEditor,
  ElementoPortada,
} from "@/lib/tienda-diseno/types";
interface EditorTiendaProps {
  dominioEnlace?: string | null;
  formatoEnlace?: string;
  datosIniciales: DatosRenderTienda;
  borradorUpdatedAt: string;
  mostrarPasoAlta?: boolean;
}
type Operacion = "guardar" | "publicar" | null;
function esObjeto(
  valor: unknown,
): valor is Record<string, unknown> {
  return (
    valor !== null &&
    typeof valor === "object" &&
    !Array.isArray(valor)
  );
}
function firmaConfig(config: ConfigDiseno): string {
  return JSON.stringify(
    Object.entries(config).sort(([a], [b]) => a.localeCompare(b)),
  );
}
export default function EditorTienda({
  datosIniciales,
  formatoEnlace,
  dominioEnlace,
  borradorUpdatedAt,
  mostrarPasoAlta,
}: EditorTiendaProps) {
  const [logoTienda, setLogoTienda] = useState(datosIniciales.tienda.logo ?? null);
  const cambiarLogo = useCallback((logo: string) => setLogoTienda(logo), []);
  const [config, setConfig] = useState<ConfigDiseno>(() => ({
    ...datosIniciales.config,
  }));
  const [firmaGuardada, setFirmaGuardada] = useState(() =>
    firmaConfig(datosIniciales.config),
  );
  const [updatedAt, setUpdatedAt] = useState(borradorUpdatedAt);
  const [versionPublicada, setVersionPublicada] =
    useState<string | null>(null);
  const [operacion, setOperacion] = useState<Operacion>(null);
  const operacionRef = useRef<Operacion>(null);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const subiendoImagenRef = useRef(false);
  const [aviso, setAviso] = useState<AvisoEditor | null>(null);
  const [dispositivo, setDispositivo] = useState<
    "escritorio" | "movil"
  >("escritorio");
  const [estadoPreview, setEstadoPreview] = useState<EstadoVistaPrevia>("actualizando");
  const [modoSeleccion, setModoSeleccion] = useState(true);
  const [seccionSeleccionada, setSeccionSeleccionada] =
    useState<SeccionEditor | null>(null);
  const [elementoSeleccionado, setElementoSeleccionado] = useState<ElementoPortada | null>(null);
  const [revisionSeleccion, setRevisionSeleccion] = useState(0);
  const panel = usePanelEditor(subiendoImagenRef);
  const ocupado = operacion !== null;
  const hayCambios = firmaConfig(config) !== firmaGuardada;
  const publicadoEnEstaSesion = versionPublicada === updatedAt;
  const configValida = useMemo(
    () => validarConfig(config).valido,
    [config],
  );
  const datosPreview = useMemo<DatosRenderTienda>(
    () => ({
      ...datosIniciales,
      tienda: { ...datosIniciales.tienda, logo: logoTienda },
      config: normalizarConfig(config, datosIniciales.config),
    }),
    [datosIniciales, config, logoTienda],
  );
  const cambiarEstadoSubida = useCallback((subiendo: boolean) => {
    subiendoImagenRef.current = subiendo;
    setSubiendoImagen(subiendo);
    if (subiendo) setAviso(null);
  }, []);
  const cambiarConfig = (nuevaConfig: ConfigDiseno) => {
    if (operacionRef.current) return;
    // Recibe también la URL de la imagen al finalizar la subida.
    setConfig(nuevaConfig);
    setAviso(null);
  };
  const seleccionarSeccion = (seccion: SeccionEditor, elemento: ElementoPortada | null = null) => {
    if (subiendoImagenRef.current) return;
    setSeccionSeleccionada(seccion);
    setElementoSeleccionado(seccion === "portada" ? elemento : null);
    setRevisionSeleccion((actual) => actual + 1);
    panel.abrirPanel();
  };
  const seleccionarDesdeSidebar = (
    seccion: SeccionEditor | null,
  ) => {
    if (subiendoImagenRef.current) return;
    setSeccionSeleccionada(seccion);
    setElementoSeleccionado(null);
  };
  const guardarBorrador = async () => {
    if (
      operacionRef.current ||
      subiendoImagenRef.current ||
      !hayCambios
    ) {
      return;
    }
    const validacion = validarConfig(config);
    if (!validacion.valido) {
      setAviso({
        tipo: "error",
        texto: "Revisa la configuración antes de guardar el borrador.",
      });
      return;
    }
    operacionRef.current = "guardar";
    setOperacion("guardar");
    setAviso(null);
    try {
      const response = await fetch("/api/tienda-diseno/borrador", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantilla: datosIniciales.plantilla,
          config: validacion.config,
          version_config: VERSION_CONFIG,
          expectedUpdatedAt: updatedAt,
        }),
      });
      const resultado: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          esObjeto(resultado) && typeof resultado.error === "string"
            ? resultado.error
            : "No pudimos guardar el borrador.",
        );
      }
      if (!esObjeto(resultado) || !esObjeto(resultado.borrador)) {
        throw new Error(
          "La respuesta del servidor no es válida. Recarga el editor.",
        );
      }
      const borrador = resultado.borrador;
      if (
        borrador.catalogo_id !== datosIniciales.tienda.id ||
        borrador.plantilla !== datosIniciales.plantilla ||
        borrador.version_config !== VERSION_CONFIG ||
        typeof borrador.updated_at !== "string" ||
        !Number.isFinite(Date.parse(borrador.updated_at))
      ) {
        throw new Error(
          "No pudimos confirmar el guardado. Recarga el editor.",
        );
      }
      const configGuardada = validarConfig(borrador.config);
      if (!configGuardada.valido) {
        throw new Error(
          "La configuración guardada no es válida. Recarga el editor.",
        );
      }
      setConfig(configGuardada.config);
      setFirmaGuardada(firmaConfig(configGuardada.config));
      setUpdatedAt(borrador.updated_at);
      setAviso({
        tipo: "exito",
        texto: "Borrador guardado. Ya puedes publicar esta versión.",
      });
    } catch (error) {
      setAviso({
        tipo: "error",
        texto:
          error instanceof Error
            ? error.message
            : "No pudimos guardar el borrador.",
      });
    } finally {
      operacionRef.current = null;
      setOperacion(null);
    }
  };
  const publicarDiseno = async () => {
    if (
      operacionRef.current ||
      subiendoImagenRef.current ||
      hayCambios ||
      !configValida ||
      publicadoEnEstaSesion
    ) {
      return;
    }
    operacionRef.current = "publicar";
    setOperacion("publicar");
    setAviso(null);
    try {
      const response = await fetch("/api/tienda-diseno/publicar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedUpdatedAt: updatedAt,
        }),
      });
      const resultado: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          esObjeto(resultado) && typeof resultado.error === "string"
            ? resultado.error
            : "No pudimos publicar el diseño.",
        );
      }
      if (!esObjeto(resultado) || !esObjeto(resultado.publicado)) {
        throw new Error(
          "No pudimos confirmar la publicación. Recarga el editor.",
        );
      }
      const publicado = resultado.publicado;
      const configPublicada = validarConfig(publicado.config);
      if (
        publicado.catalogo_id !== datosIniciales.tienda.id ||
        publicado.plantilla !== datosIniciales.plantilla ||
        publicado.version_config !== VERSION_CONFIG ||
        typeof publicado.publicado_at !== "string" ||
        !Number.isFinite(Date.parse(publicado.publicado_at)) ||
        !configPublicada.valido
      ) {
        throw new Error(
          "La respuesta de publicación no es válida. Recarga el editor.",
        );
      }
      if (firmaConfig(configPublicada.config) !== firmaGuardada) {
        throw new Error(
          "El diseño publicado no coincide con tu borrador. Recarga el editor para comprobarlo.",
        );
      }
      setVersionPublicada(updatedAt);
      setAviso({
        tipo: "exito",
        texto: "Tu tienda ya está publicada.",
        sitioPublicado: datosIniciales.tienda.slug
          ? { ruta: urlPublica(datosIniciales.tienda.slug, false, formatoEnlace, dominioEnlace), tipo: "tienda" }
          : undefined,
      });
    } catch (error) {
      setAviso({
        tipo: "error",
        texto:
          error instanceof Error
            ? error.message
            : "No pudimos publicar el diseño.",
      });
    } finally {
      operacionRef.current = null;
      setOperacion(null);
    }
  };
  const textoEstado = subiendoImagen
    ? "Preparando y subiendo imagen..."
    : operacion === "guardar"
      ? "Guardando borrador..."
      : operacion === "publicar"
        ? "Publicando diseño..."
        : hayCambios
          ? "Cambios sin guardar"
          : publicadoEnEstaSesion
            ? "Diseño publicado"
            : "Borrador guardado";
  return (
    <EditorSitio
      nombre={datosIniciales.tienda.nombre}
      mostrarPasoAlta={mostrarPasoAlta}
      volver="/dashboard/tienda-online"
      textoEstado={textoEstado}
      operacion={operacion}
      subiendoImagen={subiendoImagen}
      salidaBloqueada={() => Boolean(operacionRef.current || subiendoImagenRef.current)}
      hayCambios={hayCambios}
      configValida={configValida}
      guardarBorrador={guardarBorrador}
      publicar={publicarDiseno}
      publicadoEnEstaSesion={publicadoEnEstaSesion}
      dispositivo={dispositivo}
      setDispositivo={setDispositivo}
      seleccion={{
        activa: modoSeleccion,
        alternar: () => setModoSeleccion((actual) => !actual),
        volver: seccionSeleccionada ? () => seleccionarDesdeSidebar(null) : undefined,
      }}
      etiquetaPanel={SECCIONES_EDITOR.find((item) => item.id === seccionSeleccionada)?.nombre ?? "Personalizar tienda"}
      estadoPreview={estadoPreview}
      aviso={aviso}
      cerrarAviso={() => setAviso(null)}
      panel={panel}
      opciones={
            <EditorSidebar
              catalogoId={datosIniciales.tienda.id}
              logo={logoTienda}
              onLogoActualizado={cambiarLogo}
              config={config}
              categorias={datosIniciales.categorias}
              plantilla={datosIniciales.plantilla}
              seccionSeleccionada={seccionSeleccionada}
              elementoSeleccionado={elementoSeleccionado}
              revisionSeleccion={revisionSeleccion}
              onSeleccionarSeccion={seleccionarDesdeSidebar}
              onCambiarConfig={cambiarConfig}
              disabled={ocupado}
              onSubiendoImagenChange={cambiarEstadoSubida}
            />
      }
      vistaPrevia={
          <EditorPreview
            datos={datosPreview}
            dispositivo={dispositivo}
            modoSeleccion={modoSeleccion}
            seccionSeleccionada={seccionSeleccionada}
            elementoSeleccionado={elementoSeleccionado}
            onSeleccionarSeccion={seleccionarSeccion}
            onEstadoChange={setEstadoPreview}
          />
      }
    />
  );
}
