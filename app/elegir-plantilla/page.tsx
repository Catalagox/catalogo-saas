"use client";
import { medir } from "@/components/analitica/Medicion";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Globe2,
  LayoutTemplate,
  Loader2,
  ShoppingBag,
  X,
} from "lucide-react";

type Filtro = "todas" | "gratis" | "tiendas";
type TipoPlantilla = "pagina" | "tienda";
type TipoEnlace = "ruta" | "subdominio";

type Plantilla = {
  id: string;
  nombre: string;
  descripcion: string;
  tipo: TipoPlantilla;
  estilo: string;
  color: string;
  fondo: string;
  texto: string;
  caracteristicas: string[];
};

const PLANTILLAS: Plantilla[] = [
  {
    id: "minimalista",
    nombre: "Minimalista",
    descripcion: "Ideal para compartir enlaces y presentar tu negocio.",
    tipo: "pagina",
    estilo: "Sencilla",
    color: "#16a34a",
    fondo: "#f8fafc",
    texto: "#111827",
    caracteristicas: ["Presentación", "Enlaces", "Redes sociales"],
  },
  {
    id: "moderna",
    nombre: "Moderna",
    descripcion: "Una página moderna con colores y botones personalizados.",
    tipo: "pagina",
    estilo: "Sencilla",
    color: "#7c3aed",
    fondo: "#f5f3ff",
    texto: "#312e81",
    caracteristicas: ["Enlaces", "Botones", "Redes sociales"],
  },
  {
    id: "profesional",
    nombre: "Profesional",
    descripcion: "Perfecta para profesionales y marcas personales.",
    tipo: "pagina",
    estilo: "Sencilla",
    color: "#0f766e",
    fondo: "#f0fdfa",
    texto: "#134e4a",
    caracteristicas: ["Perfil", "Servicios", "Contacto"],
  },
  {
    id: "negocios",
    nombre: "Negocios",
    descripcion: "Presenta tu negocio, sus servicios y formas de contacto.",
    tipo: "pagina",
    estilo: "Completa",
    color: "#2563eb",
    fondo: "#eff6ff",
    texto: "#1e3a8a",
    caracteristicas: ["Portada", "Servicios", "Contacto"],
  },
  {
    id: "corporativa",
    nombre: "Corporativa",
    descripcion: "Un diseño elegante para empresas y emprendimientos.",
    tipo: "pagina",
    estilo: "Completa",
    color: "#334155",
    fondo: "#f1f5f9",
    texto: "#0f172a",
    caracteristicas: ["Empresa", "Servicios", "Información"],
  },
  {
    id: "servicios",
    nombre: "Servicios",
    descripcion: "Ideal para técnicos, consultores y trabajadores independientes.",
    tipo: "pagina",
    estilo: "Completa",
    color: "#ea580c",
    fondo: "#fff7ed",
    texto: "#7c2d12",
    caracteristicas: ["Servicios", "Presentación", "WhatsApp"],
  },
  {
    id: "clasica",
    nombre: "Tienda Clásica",
    descripcion: "Un catálogo organizado para mostrar y vender productos.",
    tipo: "tienda",
    estilo: "Tienda online",
    color: "#16a34a",
    fondo: "#f8fafc",
    texto: "#111827",
    caracteristicas: ["Productos", "Categorías", "Carrito"],
  },
  {
    id: "moderna-tienda",
    nombre: "Tienda Moderna",
    descripcion: "Una tienda online con un diseño moderno y personalizable.",
    tipo: "tienda",
    estilo: "Tienda online",
    color: "#111827",
    fondo: "#f9fafb",
    texto: "#111827",
    caracteristicas: ["Productos", "Pedidos", "Carrito"],
  },
];

function VistaPlantilla({ plantilla }: { plantilla: Plantilla }) {
  return (
    <div
      className="flex min-h-[250px] flex-col overflow-hidden rounded-2xl"
      style={{
        backgroundColor: plantilla.fondo,
        color: plantilla.texto,
      }}
    >
      <div className="flex items-center justify-between border-b border-black/5 px-5 py-4">
        <span className="text-sm font-black">Mi Negocio</span>
        <Globe2 size={17} />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-8 text-center">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl text-white"
          style={{ backgroundColor: plantilla.color }}
        >
          {plantilla.tipo === "tienda" ? (
            <ShoppingBag size={26} />
          ) : (
            <Globe2 size={26} />
          )}
        </div>

        <div>
          <h3 className="text-xl font-black">
            {plantilla.tipo === "tienda"
              ? "Nuestra tienda online"
              : "Bienvenido a nuestra página"}
          </h3>

          <p className="mt-2 text-xs opacity-70">
            Conoce nuestros productos, servicios y novedades.
          </p>
        </div>

        {plantilla.tipo === "tienda" ? (
          <div className="grid w-full grid-cols-3 gap-2">
            {["Producto 1", "Producto 2", "Producto 3"].map((producto) => (
              <div
                key={producto}
                className="rounded-xl bg-white p-2 shadow-sm"
              >
                <div className="mb-2 aspect-square rounded-lg bg-gray-200" />
                <p className="text-[10px] font-semibold text-gray-700">
                  {producto}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex w-full max-w-[230px] flex-col gap-2">
            {["Nuestros servicios", "WhatsApp", "Instagram"].map(
              (enlace) => (
                <div
                  key={enlace}
                  className="rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: plantilla.color }}
                >
                  {enlace}
                </div>
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ElegirPlantillaPage() {
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [vistaPrevia, setVistaPrevia] = useState<Plantilla | null>(null);
  const [configurando, setConfigurando] = useState<Plantilla | null>(null);
  const [nombre, setNombre] = useState("");
  const [slug, setSlug] = useState("");
  const [tipoEnlace, setTipoEnlace] = useState<TipoEnlace>("ruta");
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState("");
  const [paginaCreada, setPaginaCreada] = useState(false);

  function comenzarConfiguracion(plantilla: Plantilla) {
    setVistaPrevia(null);
    if (plantilla.tipo !== "pagina") return;
    medir("plantilla_seleccionada");
    setConfigurando(plantilla);
    setNombre("");
    setSlug("");
    setTipoEnlace("ruta");
    setError("");
    setPaginaCreada(false);
  }

  function normalizarSlug(valor: string) {
    return valor
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-\s]/g, "-")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 63);
  }

  async function crearPagina(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configurando || creando || paginaCreada) return;

    const nombreLimpio = nombre.trim();
    if (nombreLimpio.length < 3 || nombreLimpio.length > 120) {
      setError("El nombre debe tener entre 3 y 120 caracteres.");
      return;
    }
    if (slug.length < 3 || slug.length > 63 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError("El enlace debe tener entre 3 y 63 caracteres, con letras, números o guiones.");
      return;
    }

    setCreando(true);
    setError("");
    try {
      const respuesta = await fetch("/api/paginas-web/crear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreLimpio,
          slug,
          plantillaId: configurando.id,
          tipoEnlace,
        }),
      });
      const resultado: { error?: string; ok?: boolean } = await respuesta.json();
      if (!respuesta.ok || !resultado.ok) {
        setError(resultado.error || "No pudimos crear la página. Inténtalo nuevamente.");
        return;
      }
      medir("usuario_elegido");
      setPaginaCreada(true);
    } catch {
      setError("No se pudo conectar con el servidor. Inténtalo nuevamente.");
    } finally {
      setCreando(false);
    }
  }

  const plantillasFiltradas = useMemo(() => {
    if (filtro === "gratis") {
      return PLANTILLAS.filter((p) => p.tipo === "pagina");
    }

    if (filtro === "tiendas") {
      return PLANTILLAS.filter((p) => p.tipo === "tienda");
    }

    return PLANTILLAS;
  }, [filtro]);

  return (
    <main className="min-h-screen bg-[#f8fafc] text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link href="/" className="text-2xl font-black text-green-600">
            Linkes.bio
          </Link>

          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-green-600"
          >
            <ArrowLeft size={17} />
            <span className="hidden sm:inline">Volver al panel</span>
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-12">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
            <LayoutTemplate size={17} />
            Plantillas Linkes.bio
          </div>

          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
            Elige cómo quieres comenzar
          </h1>

          <p className="mt-5 text-base leading-relaxed text-gray-500">
            Crea tu página web gratis o elige una plantilla para tu tienda
            online. Personaliza el diseño y dale presencia a tu negocio en
            Internet.
          </p>
        </div>

        <div className="mb-9 flex flex-wrap justify-center gap-3">
          {(
            [
              { id: "todas", nombre: "Todas" },
              { id: "gratis", nombre: "Páginas web gratis" },
              { id: "tiendas", nombre: "Tiendas online" },
            ] as const
          ).map((opcion) => (
            <button
              key={opcion.id}
              type="button"
              onClick={() => setFiltro(opcion.id)}
              className={`rounded-full px-5 py-3 text-sm font-bold transition ${
                filtro === opcion.id
                  ? "bg-green-600 text-white shadow-md"
                  : "border border-gray-200 bg-white text-gray-600 hover:border-green-400"
              }`}
            >
              {opcion.nombre}
            </button>
          ))}
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {plantillasFiltradas.map((plantilla) => (
            <article
              key={plantilla.id}
              className="overflow-hidden rounded-3xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <VistaPlantilla plantilla={plantilla} />

              <div className="px-2 pb-2 pt-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-xl font-extrabold">
                    {plantilla.nombre}
                  </h2>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      plantilla.tipo === "pagina"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-900 text-white"
                    }`}
                  >
                    {plantilla.tipo === "pagina" ? "Gratis" : "De pago"}
                  </span>
                </div>

                <p className="min-h-12 text-sm leading-relaxed text-gray-500">
                  {plantilla.descripcion}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {plantilla.caracteristicas.map((caracteristica) => (
                    <span
                      key={caracteristica}
                      className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-medium text-gray-600"
                    >
                      {caracteristica}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setVistaPrevia(plantilla)}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 font-bold text-white transition hover:bg-gray-700"
                >
                  <Eye size={18} />
                  Vista previa
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {vistaPrevia && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setVistaPrevia(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Vista previa de ${vistaPrevia.nombre}`}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 p-5">
              <div>
                <h2 className="text-xl font-black">
                  {vistaPrevia.nombre}
                </h2>
                <p className="text-sm text-gray-500">
                  {vistaPrevia.estilo}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setVistaPrevia(null)}
                aria-label="Cerrar vista previa"
                className="rounded-xl p-2 hover:bg-gray-100"
              >
                <X size={22} />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              <VistaPlantilla plantilla={vistaPrevia} />

              <div className="mt-6 space-y-3">
                {vistaPrevia.caracteristicas.map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm">
                    <Check size={17} className="text-green-600" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-200 p-5">
              <button
                type="button"
                onClick={() => comenzarConfiguracion(vistaPrevia)}
                disabled={vistaPrevia.tipo === "tienda"}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3.5 font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
              >
                {vistaPrevia.tipo === "pagina" ? "Usar esta plantilla" : "Tienda de pago — próximamente"}
                {vistaPrevia.tipo === "pagina" && <ArrowRight size={19} />}
              </button>
              <p className="mt-2 text-center text-xs text-gray-500">
                {vistaPrevia.tipo === "pagina"
                  ? "Podrás personalizarla después de crearla."
                  : "La contratación de tiendas seguirá en el sistema de planes actual."}
              </p>
            </div>
          </div>
        </div>
      )}

      {configurando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div role="dialog" aria-modal="true" aria-label="Configura tu página web" className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-green-600">Plantilla {configurando.nombre} · Gratis</p>
                <h2 className="mt-1 text-2xl font-black">Configura tu página web</h2>
              </div>
              <button type="button" aria-label="Cerrar formulario" disabled={creando} onClick={() => setConfigurando(null)} className="rounded-lg p-2 hover:bg-gray-100 disabled:opacity-50"><X size={22} /></button>
            </div>

            {paginaCreada ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-green-50 p-5 text-green-800">
                  <div className="mb-2 flex items-center gap-2 font-extrabold"><Check size={22} /> ¡Página creada!</div>
                  <p className="text-sm">Guardamos tu página como borrador. Todavía no está publicada: el editor y la activación de los enlaces se implementarán en los siguientes pasos.</p>
                </div>
                <button type="button" onClick={() => setConfigurando(null)} className="w-full rounded-xl bg-gray-900 px-5 py-3 font-bold text-white">Entendido</button>
              </div>
            ) : (
              <form onSubmit={crearPagina} className="space-y-5">
                <div>
                  <label htmlFor="nombre-pagina" className="mb-2 block text-sm font-bold">Nombre de tu página</label>
                  <input id="nombre-pagina" required minLength={3} maxLength={120} value={nombre} onChange={(event) => {
                    const valor = event.target.value;
                    setNombre(valor);
                    if (!slug || slug === normalizarSlug(nombre)) setSlug(normalizarSlug(valor));
                  }} placeholder="Ejemplo: Mi Negocio" className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-green-600" />
                </div>
                <div>
                  <label htmlFor="slug-pagina" className="mb-2 block text-sm font-bold">Personaliza tu enlace</label>
                  <input id="slug-pagina" required minLength={3} maxLength={63} value={slug} onChange={(event) => setSlug(normalizarSlug(event.target.value))} placeholder="mi-negocio" className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-green-600" />
                  <p className="mt-1 text-xs text-gray-500">Solo letras, números y guiones.</p>
                </div>
                <fieldset className="space-y-3">
                  <legend className="mb-2 text-sm font-bold">¿Cómo quieres tu enlace?</legend>
                  <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${tipoEnlace === "ruta" ? "border-green-600 bg-green-50" : "border-gray-200"}`}>
                    <input type="radio" name="tipoEnlace" checked={tipoEnlace === "ruta"} onChange={() => setTipoEnlace("ruta")} className="mt-1 accent-green-600" />
                    <span className="break-all text-sm font-semibold">linkes.bio/{slug || "mi-negocio"}</span>
                  </label>
                  <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${tipoEnlace === "subdominio" ? "border-green-600 bg-green-50" : "border-gray-200"}`}>
                    <input type="radio" name="tipoEnlace" checked={tipoEnlace === "subdominio"} onChange={() => setTipoEnlace("subdominio")} className="mt-1 accent-green-600" />
                    <span className="break-all text-sm font-semibold">{slug || "mi-negocio"}.linkes.bio</span>
                  </label>
                </fieldset>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Enlace elegido (se activará al implementar la publicación)</p>
                  <p className="mt-1 break-all text-sm font-bold text-green-700">{tipoEnlace === "ruta" ? `https://linkes.bio/${slug || "mi-negocio"}` : `https://${slug || "mi-negocio"}.linkes.bio`}</p>
                </div>
                {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}
                <button type="submit" disabled={creando} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3.5 font-bold text-white hover:bg-green-700 disabled:cursor-wait disabled:opacity-60">
                  {creando ? <><Loader2 size={19} className="animate-spin" /> Creando página...</> : <>Crear mi página web <ArrowRight size={19} /></>}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}