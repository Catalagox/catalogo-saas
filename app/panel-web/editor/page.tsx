"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, Eye, EyeOff,
  Link2, LoaderCircle, Plus, Save, Settings2, Trash2, X,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import Minimalista, { type ConfiguracionMinimalista } from "@/components/paginas-web/plantillas/Minimalista";

type Tab = "contenido" | "diseno" | "configuracion" | "seccion";
type Bloque = {
  id: string;
  tipo: "titulo" | "texto" | "boton";
  texto: string;
  url?: string;
  visible: boolean;
};
type Configuracion = {
  version: number;
  plantilla: string;
  nombre: string;
  color: string;
  fondo: string;
  bloques: Bloque[];
  foto?: string;
  profesion?: string;
  descripcion?: string;
};
type Pagina = { id: string; nombre: string; plantilla_id: string; publicada: boolean };

const COLOR_INICIAL = "#16a34a";
const FONDO_INICIAL = "#f8fafc";
const COLORES = ["#16a34a", "#111827", "#2563eb", "#7c3aed", "#ea580c"];

function bloqueNuevo(tipo: Bloque["tipo"], texto?: string): Bloque {
  return {
    id: crypto.randomUUID(),
    tipo,
    texto: texto ?? (tipo === "titulo" ? "Nuevo título" : tipo === "texto" ? "Escribe aquí tu texto" : "Nuevo enlace"),
    url: tipo === "boton" ? "https://" : undefined,
    visible: true,
  };
}

function configuracionInicial(nombre: string, plantilla: string): Configuracion {
  return {
    version: 1,
    plantilla,
    nombre,
    color: COLOR_INICIAL,
    fondo: FONDO_INICIAL,
    bloques: [
      bloqueNuevo("titulo", "Bienvenido a nuestra página"),
      bloqueNuevo("texto", "Conoce nuestros productos, servicios y novedades."),
      bloqueNuevo("boton", "Nuestros servicios"),
      bloqueNuevo("boton", "WhatsApp"),
      bloqueNuevo("boton", "Instagram"),
    ],
  };
}

function leerConfiguracion(valor: unknown, nombre: string, plantilla: string): Configuracion {
  const base = configuracionInicial(nombre, plantilla);
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return base;
  const obj = valor as Record<string, unknown>;
  const bloques = Array.isArray(obj.bloques)
    ? obj.bloques.flatMap((item): Bloque[] => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return [];
        const b = item as Record<string, unknown>;
        if (b.tipo !== "titulo" && b.tipo !== "texto" && b.tipo !== "boton") return [];
        return [{
          id: typeof b.id === "string" && b.id ? b.id : crypto.randomUUID(),
          tipo: b.tipo,
          texto: typeof b.texto === "string" ? b.texto : "",
          url: typeof b.url === "string" ? b.url : undefined,
          visible: b.visible !== false,
        }];
      })
    : base.bloques;
  return {
    version: 1,
    plantilla,
    nombre: typeof obj.nombre === "string" ? obj.nombre : nombre,
    color: typeof obj.color === "string" && /^#[0-9a-fA-F]{6}$/.test(obj.color) ? obj.color : COLOR_INICIAL,
    fondo: typeof obj.fondo === "string" && /^#[0-9a-fA-F]{6}$/.test(obj.fondo) ? obj.fondo : FONDO_INICIAL,
    bloques,
    foto: typeof obj.foto === "string" ? obj.foto : "",
    profesion: typeof obj.profesion === "string" ? obj.profesion : (bloques.find((b) => b.tipo === "titulo")?.texto ?? ""),
    descripcion: typeof obj.descripcion === "string" ? obj.descripcion : (bloques.find((b) => b.tipo === "texto")?.texto ?? ""),
  };
}

export default function EditorPaginaWeb() {
  const router = useRouter();
  const [pagina, setPagina] = useState<Pagina | null>(null);
  const [config, setConfig] = useState<Configuracion | null>(null);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("contenido");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [cambios, setCambios] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [soloVista, setSoloVista] = useState(false);

  useEffect(() => {
    let activo = true;
    async function cargar() {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) { router.replace("/auth?redirect=%2Fpanel-web%2Feditor"); return; }
        const { data: p, error: pError } = await supabase
          .from("paginas_web")
          .select("id, nombre, plantilla_id, publicada")
          .eq("user_id", user.id)
          .maybeSingle();
        if (pError) throw pError;
        if (!p) { router.replace("/elegir-plantilla"); return; }
        const { data: borrador, error: bError } = await supabase
          .from("paginas_web_borradores")
          .select("configuracion")
          .eq("pagina_id", p.id)
          .single();
        if (bError) throw bError;
        if (!activo) return;
        setPagina(p as Pagina);
        setConfig(leerConfiguracion(borrador.configuracion, p.nombre, p.plantilla_id));
      } catch (e) {
        console.error("Error cargando editor:", e);
        if (activo) setError("No pudimos cargar el borrador. Comprueba tu conexión e inténtalo nuevamente.");
      } finally {
        if (activo) setCargando(false);
      }
    }
    void cargar();
    return () => { activo = false; };
  }, [router]);

  const seleccionado = useMemo(() => config?.bloques.find((b) => b.id === seleccion) ?? null, [config, seleccion]);

  const actualizar = useCallback((fn: (actual: Configuracion) => Configuracion) => {
    setConfig((actual) => actual ? fn(actual) : actual);
    setCambios(true);
    setMensaje("");
  }, []);

  function actualizarBloque(id: string, patch: Partial<Bloque>) {
    actualizar((actual) => ({ ...actual, bloques: actual.bloques.map((b) => b.id === id ? { ...b, ...patch } : b) }));
  }

  function agregarBloque(tipo: Bloque["tipo"]) {
    const bloque = bloqueNuevo(tipo);
    actualizar((actual) => ({ ...actual, bloques: [...actual.bloques, bloque] }));
    setSeleccion(bloque.id);
    setTab("contenido");
    setSoloVista(false);
  }

  function eliminarBloque(id: string) {
    actualizar((actual) => ({ ...actual, bloques: actual.bloques.filter((b) => b.id !== id) }));
    setSeleccion(null);
  }

  function moverBloque(id: string, desplazamiento: number) {
    actualizar((actual) => {
      const lista = [...actual.bloques];
      const origen = lista.findIndex((b) => b.id === id);
      const destino = origen + desplazamiento;
      if (origen < 0 || destino < 0 || destino >= lista.length) return actual;
      [lista[origen], lista[destino]] = [lista[destino], lista[origen]];
      return { ...actual, bloques: lista };
    });
  }

  async function guardar() {
    if (!pagina || !config || guardando) return;
    setGuardando(true);
    setError("");
    setMensaje("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Tu sesión ha expirado.");
      const { data, error: guardarError } = await supabase
        .from("paginas_web_borradores")
        .update({ configuracion: config, updated_at: new Date().toISOString() })
        .eq("pagina_id", pagina.id)
        .select("id")
        .single();
      if (guardarError || !data) throw guardarError ?? new Error("No se guardaron los cambios.");
      setCambios(false);
      setMensaje("Cambios guardados en tu borrador.");
    } catch (e) {
      console.error("Error guardando página:", e);
      setError("No pudimos guardar los cambios. Inténtalo nuevamente.");
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) return <div className="flex min-h-dvh items-center justify-center gap-3 text-gray-600"><LoaderCircle className="animate-spin text-green-600" /> Cargando editor...</div>;
  if (error && !config) return <div className="mx-auto max-w-md p-8 text-center"><p className="text-red-600">{error}</p><button onClick={() => window.location.reload()} className="mt-5 rounded-xl bg-green-600 px-5 py-3 font-bold text-white">Reintentar</button></div>;
  if (!pagina || !config) return null;

  const perfilSeleccionado = seleccion === "perfil";
  const panelVisible = (Boolean(seleccionado) || perfilSeleccionado) && !soloVista;

  // Adaptador: conservamos el formato de bloques ya guardado en Supabase.
  const tituloPrincipal = config.bloques.find((b) => b.tipo === "titulo");
  const textoPrincipal = config.bloques.find((b) => b.tipo === "texto");
  const enlaces = config.bloques.filter((b) => b.tipo === "boton" && (b.visible || !soloVista));
  const configMinimalista: ConfiguracionMinimalista = {
    nombre: config.nombre || pagina.nombre,
    profesion: config.profesion ?? "",
    descripcion: config.descripcion ?? "",
    foto: config.foto || "",
    color: config.color,
    fondo: config.fondo,
    enlaces: enlaces.map((b, i) => ({
      id: b.id,
      texto: b.texto,
      url: b.url ?? "",
      icono: /whatsapp/i.test(b.texto) ? "whatsapp" : /instagram/i.test(b.texto) ? "instagram" : /tiktok/i.test(b.texto) ? "tiktok" : /youtube/i.test(b.texto) ? "youtube" : "servicios",
      destacado: i === 0,
    })),
  };
  const bloquesExtra = config.bloques.filter((b) => ((b.tipo === "titulo" && b.id !== tituloPrincipal?.id) || (b.tipo === "texto" && b.id !== textoPrincipal?.id)) && (b.visible || !soloVista));

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-white text-gray-900">
      <header className="z-20 flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/panel-web" aria-label="Volver al panel" className="rounded-lg p-2 hover:bg-gray-100"><ArrowLeft size={20} /></Link>
          <div className="min-w-0"><p className="truncate text-sm font-black sm:text-base">Editor de páginas web</p><p className="truncate text-xs text-gray-500">{pagina.nombre} · {pagina.plantilla_id}</p></div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700 sm:inline">Borrador</span>
          <button type="button" onClick={() => { setSoloVista((v) => !v); setSeleccion(null); }} className="rounded-lg border border-gray-200 p-2" aria-label={soloVista ? "Salir de vista previa" : "Vista previa"}>{soloVista ? <EyeOff size={19} /> : <Eye size={19} />}</button>
          <button type="button" disabled={guardando || !cambios} onClick={() => void guardar()} className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5">{guardando ? <LoaderCircle className="animate-spin" size={17} /> : <Save size={17} />}<span>{guardando ? "Guardando" : "Guardar"}</span></button>
        </div>
      </header>
      {(mensaje || error) && <div role="status" className={`shrink-0 px-4 py-2 text-center text-xs ${error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>{error || mensaje}</div>}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
         <main className="min-w-0 flex-1 overflow-y-auto" style={{ backgroundColor: config.fondo }}>
           {pagina.plantilla_id === "minimalista" ? (
             <>
               <Minimalista
                 configuracion={configMinimalista}
                 modoEditor={!soloVista}
                 onSeleccionar={(id) => {
                   if (id === "perfil" || id === "redes") setSeleccion("perfil");
                   else setSeleccion(id);
                   setTab("contenido");
                 }}
                 onCambiarFoto={(url) => actualizar((c) => ({ ...c, foto: url }))}
               />
               <div className="mx-auto max-w-2xl px-5 pb-10">
                 {bloquesExtra.map((b) => (
                   <button key={b.id} type="button" disabled={soloVista}
                     onClick={() => { setSeleccion(b.id); setTab("contenido"); }}
                     className={`my-2 block w-full rounded-xl px-4 py-3 text-center hover:outline hover:outline-2 hover:outline-green-400 ${b.tipo === "titulo" ? "text-2xl font-bold" : "text-base"}`}>
                     {b.texto}
                   </button>
                 ))}
                 {!soloVista && <div className="flex flex-wrap justify-center gap-2 py-5">
                   {(["titulo", "texto", "boton"] as const).map((tipo) => (
                     <button key={tipo} onClick={() => agregarBloque(tipo)} className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-3 text-sm font-semibold hover:border-green-500"><Plus size={16} className="mr-1 inline"/>Añadir {tipo}</button>
                   ))}
                 </div>}
               </div>
             </>
           ) : (
             <div className="mx-auto max-w-2xl px-5 py-12 text-center">
               <p className="mb-6 text-gray-600">Esta plantilla todavía no está integrada al editor visual.</p>
               {config.bloques.map((b) => <button key={b.id} onClick={() => setSeleccion(b.id)} className="mb-3 block w-full rounded-xl border p-4">{b.texto}</button>)}
             </div>
           )}
         </main>
        {panelVisible && <aside className="hidden w-[350px] shrink-0 flex-col border-l border-gray-200 bg-white md:flex xl:w-[400px]">
          <PanelEditor bloque={seleccionado} config={config} tab={tab} setTab={setTab} cerrar={() => setSeleccion(null)} actualizarBloque={actualizarBloque} actualizar={actualizar} eliminarBloque={eliminarBloque} moverBloque={moverBloque} />
        </aside>}
        {panelVisible && <div className="fixed inset-0 z-40 flex items-end bg-black/40 md:hidden" onClick={() => setSeleccion(null)}>
          <section role="dialog" aria-modal="true" aria-label="Editar bloque" onClick={(e) => e.stopPropagation()} className="flex h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl">
            <PanelEditor bloque={seleccionado} config={config} tab={tab} setTab={setTab} cerrar={() => setSeleccion(null)} actualizarBloque={actualizarBloque} actualizar={actualizar} eliminarBloque={eliminarBloque} moverBloque={moverBloque} />
          </section>
        </div>}
      </div>
      {!soloVista && <footer className="z-20 flex shrink-0 items-center justify-between gap-2 border-t border-gray-200 bg-[#1f2025] px-3 py-3 text-white md:hidden">
        <button onClick={() => { setSeleccion(null); setSoloVista(true); }} aria-label="Vista previa" className="rounded-lg p-2"><Eye size={23} /></button>
        <div className="flex gap-2"><button onClick={() => agregarBloque("titulo")} className="rounded-lg bg-black px-3 py-2 text-xs font-bold">+ Título</button><button onClick={() => agregarBloque("boton")} className="rounded-lg bg-black px-3 py-2 text-xs font-bold">+ Botón</button></div>
        <button onClick={() => { setSeleccion(config.bloques[0]?.id ?? null); setTab("diseno"); }} aria-label="Diseño" className="rounded-lg p-2"><Settings2 size={23} /></button>
      </footer>}
      {soloVista && <button onClick={() => setSoloVista(false)} className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-full bg-gray-900 px-5 py-3 text-sm font-bold text-white shadow-xl">Salir de vista previa</button>}
    </div>
  );
}

type PanelProps = {
  bloque: Bloque | null;
  config: Configuracion;
  tab: Tab;
  setTab: (tab: Tab) => void;
  cerrar: () => void;
  actualizarBloque: (id: string, patch: Partial<Bloque>) => void;
  actualizar: (fn: (actual: Configuracion) => Configuracion) => void;
  eliminarBloque: (id: string) => void;
  moverBloque: (id: string, desplazamiento: number) => void;
};

function PanelEditor({
  bloque,
  config,
  tab,
  setTab,
  cerrar,
  actualizarBloque,
  actualizar,
  eliminarBloque,
  moverBloque,
}: PanelProps) {
  const esPerfil = bloque === null;

  const campo =
    "mt-2 w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100";

  return (
    <>
      <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-4">
        <div>
          <h2 className="text-lg font-black text-gray-900">
            {esPerfil ? "Editar perfil" : `Editar ${bloque.tipo}`}
          </h2>
          <p className="text-xs text-gray-500">
            Los cambios se muestran en tiempo real
          </p>
        </div>
        <button
          type="button"
          onClick={cerrar}
          aria-label="Cerrar editor"
          className="rounded-lg p-2 hover:bg-gray-100"
        >
          <X size={22} />
        </button>
      </div>

      <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-gray-200 px-3">
        {([
          ["contenido", "Contenido"],
          ["diseno", "Diseño"],
          ["configuracion", "Configuración"],
          ["seccion", "Sección"],
        ] as [Tab, string][]).map(([id, nombre]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`shrink-0 border-b-2 px-3 py-3 text-xs font-bold transition ${
              tab === id
                ? "border-green-600 text-green-700"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            {nombre}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
        {tab === "contenido" && (
          esPerfil ? (
            <div className="space-y-5">
              <div>
                <label htmlFor="perfil-nombre" className="block text-sm font-bold">
                  Nombre de la página o persona
                </label>
                <input
                  id="perfil-nombre"
                  value={config.nombre}
                  maxLength={120}
                  onChange={(e) =>
                    actualizar((c) => ({ ...c, nombre: e.target.value }))
                  }
                  placeholder="Ejemplo: María López"
                  className={campo}
                />
              </div>
              <div>
                <label htmlFor="perfil-profesion" className="block text-sm font-bold">
                  Profesión o especialidad
                </label>
                <input
                  id="perfil-profesion"
                  value={config.profesion ?? ""}
                  maxLength={120}
                  onChange={(e) =>
                    actualizar((c) => ({ ...c, profesion: e.target.value }))
                  }
                  placeholder="Ejemplo: Marketing Digital"
                  className={campo}
                />
              </div>
              <div>
                <label htmlFor="perfil-descripcion" className="block text-sm font-bold">
                  Descripción
                </label>
                <textarea
                  id="perfil-descripcion"
                  rows={5}
                  maxLength={500}
                  value={config.descripcion ?? ""}
                  onChange={(e) =>
                    actualizar((c) => ({ ...c, descripcion: e.target.value }))
                  }
                  placeholder="Cuéntales a tus visitantes qué haces..."
                  className={campo}
                />
              </div>
              <p className="rounded-xl bg-green-50 p-3 text-xs leading-5 text-green-800">
                Para cambiar la foto, toca el círculo del perfil en la página.
                La foto de Google solo se utiliza si tú la eliges.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label htmlFor="bloque-texto" className="block text-sm font-bold">
                  {bloque.tipo === "boton"
                    ? "Texto del botón"
                    : bloque.tipo === "titulo"
                      ? "Título"
                      : "Texto"}
                </label>
                <textarea
                  id="bloque-texto"
                  rows={bloque.tipo === "texto" ? 5 : 2}
                  value={bloque.texto}
                  onChange={(e) =>
                    actualizarBloque(bloque.id, { texto: e.target.value })
                  }
                  className={campo}
                />
              </div>
              {bloque.tipo === "boton" && (
                <div>
                  <label htmlFor="bloque-url" className="block text-sm font-bold">
                    Enlace de destino
                  </label>
                  <div className="mt-2 flex items-center gap-2 rounded-xl border border-gray-300 px-3 focus-within:border-green-600">
                    <Link2 size={18} className="shrink-0 text-gray-400" />
                    <input
                      id="bloque-url"
                      type="url"
                      value={bloque.url ?? ""}
                      onChange={(e) =>
                        actualizarBloque(bloque.id, { url: e.target.value })
                      }
                      placeholder="https://ejemplo.com"
                      className="min-w-0 w-full py-3 text-sm outline-none"
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    Los enlaces funcionarán cuando la página esté publicada.
                  </p>
                </div>
              )}
            </div>
          )
        )}

        {tab === "diseno" && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-bold">Color principal</label>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {COLORES.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => actualizar((c) => ({ ...c, color }))}
                    aria-label={`Elegir color ${color}`}
                    aria-pressed={config.color === color}
                    className={`h-10 w-10 rounded-full border-4 shadow-sm ${
                      config.color === color ? "border-gray-900" : "border-white"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <input
                  aria-label="Color principal personalizado"
                  type="color"
                  value={config.color}
                  onChange={(e) =>
                    actualizar((c) => ({ ...c, color: e.target.value }))
                  }
                  className="h-10 w-10 cursor-pointer"
                />
              </div>
            </div>
            <div>
              <label htmlFor="color-fondo" className="block text-sm font-bold">
                Color de fondo
              </label>
              <input
                id="color-fondo"
                type="color"
                value={config.fondo}
                onChange={(e) =>
                  actualizar((c) => ({ ...c, fondo: e.target.value }))
                }
                className="mt-2 h-12 w-24 cursor-pointer"
              />
            </div>
          </div>
        )}

        {tab === "configuracion" && (
          bloque ? (
            <label className="flex items-center gap-3 rounded-xl border border-gray-200 p-4 text-sm font-semibold">
              <input
                type="checkbox"
                checked={bloque.visible}
                onChange={(e) =>
                  actualizarBloque(bloque.id, { visible: e.target.checked })
                }
                className="h-5 w-5 accent-green-600"
              />
              Mostrar este bloque
            </label>
          ) : (
            <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
              La configuración general del perfil se ampliará próximamente.
              Puedes editar sus datos en Contenido y sus colores en Diseño.
            </p>
          )
        )}

        {tab === "seccion" && (
          bloque ? (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Cambia el orden de este bloque dentro de la página.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => moverBloque(bloque.id, -1)}
                  className="flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold hover:bg-gray-50"
                >
                  <ArrowUp size={17} /> Subir
                </button>
                <button
                  type="button"
                  onClick={() => moverBloque(bloque.id, 1)}
                  className="flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold hover:bg-gray-50"
                >
                  <ArrowDown size={17} /> Bajar
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("¿Eliminar este bloque de la página?")) {
                    eliminarBloque(bloque.id);
                  }
                }}
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 hover:bg-red-100"
              >
                <Trash2 size={17} /> Eliminar bloque
              </button>
            </div>
          ) : (
            <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
              Selecciona un botón, título o texto de la página para organizarlo.
            </p>
          )
        )}
      </div>

      <div className="shrink-0 border-t border-gray-200 p-4">
        <button
          type="button"
          onClick={cerrar}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 font-bold text-white hover:bg-green-700"
        >
          <Check size={18} /> Listo
        </button>
        <p className="mt-2 text-center text-xs text-gray-500">
          Usa Guardar en la barra superior para conservar los cambios.
        </p>
      </div>
    </>
  );
}
