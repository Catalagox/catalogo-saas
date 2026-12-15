"use client";

import { urlPublica } from "@/lib/sitios/direccion-publica";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { PageHeader } from "@/components/dashboard/PageHeader";
import {
  MenuSquare,
  Package,
  Tags,
  QrCode,
  Palette,
  PanelsTopLeft,
  Globe,
  PlusCircle,
  Play,
  AlertCircle,
  RefreshCw,
  Crown,
} from "lucide-react";
type Catalogo = {
  id: string;
  nombre: string;
  slug: string;
  created_at: string;
  plan_vence_el: string | null;
  formato_enlace_publico: string;
  dominio_enlace_publico: string | null;
  tipo_sitio: "tienda" | "pagina_web";
};
export default function DashboardPage() {
  const router = useRouter();
  const [paginaPublicada, setPaginaPublicada] = useState(false);
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [productosCount, setProductosCount] = useState(0);
  const [categoriasCount, setCategoriasCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const irA = (ruta: string) => {
    router.push(ruta);
  };
  const inicializar = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        router.replace("/auth?redirect=%2Fdashboard");
        return;
      }
      const { data: catalogoData, error: catalogoError } = await supabase
        .from("catalogos")
        .select("id, nombre, slug, created_at, plan_vence_el, tipo_sitio, formato_enlace_publico, dominio_enlace_publico")
        .eq("user_id", user.id)
        .maybeSingle();

      if (catalogoError) throw catalogoError;
      if (!catalogoData) {
        router.replace("/onboarding?next=%2Fdashboard");
        return;
      }

      setCatalogo(catalogoData);
      if (catalogoData.tipo_sitio === "pagina_web") {
        const { data: publicacion } = catalogoData.slug
          ? await supabase.rpc("obtener_bloques_publicados", { p_slug: catalogoData.slug }).maybeSingle()
          : { data: null };
        setPaginaPublicada(Boolean(publicacion));
        setLoading(false);
        return;
      }

      const [productosResult, categoriasResult] = await Promise.all([
        supabase
          .from("productos")
          .select("id", { count: "exact", head: true })
          .eq("catalogo_id", catalogoData.id),
        supabase
          .from("categorias")
          .select("id", { count: "exact", head: true })
          .eq("catalogo_id", catalogoData.id),
      ]);
      if (productosResult.error) throw productosResult.error;
      if (categoriasResult.error) throw categoriasResult.error;
      setProductosCount(productosResult.count ?? 0);
      setCategoriasCount(categoriasResult.count ?? 0);
      setLoading(false);
    } catch (error) {
      console.error("Error al cargar el dashboard:", error);
      setErrorMsg(
        "No pudimos cargar la información del panel. Inténtalo nuevamente.",
      );
      setLoading(false);
    }
  }, [router]);
  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.get("success") === "true") {
      currentUrl.searchParams.delete("success");
      window.history.replaceState(
        window.history.state,
        document.title,
        `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`,
      );
    }
    void inicializar();
  }, [inicializar]);
  if (loading) {
    return (
      <div
        role="status"
        aria-label="Cargando panel de control"
        className="w-full animate-pulse px-4 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-6xl space-y-6 md:space-y-10">
          <div className="h-12 w-full max-w-64 rounded-xl bg-[var(--bg-tertiary)]" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
              <div
                key={item}
                className="flex h-36 flex-col justify-between rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5"
              >
                <div className="h-8 w-8 rounded-lg bg-[var(--bg-tertiary)]" />
                <div className="space-y-2">
                  <div className="h-6 w-1/2 rounded bg-[var(--bg-tertiary)]" />
                  <div className="h-3 w-3/4 rounded bg-[var(--bg-tertiary)]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (errorMsg) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center px-4">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-red-500/20 bg-[var(--bg-card)] p-8 text-center"
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-[var(--color-danger)]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            No pudimos cargar el panel
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {errorMsg}
          </p>
          <button
            type="button"
            onClick={() => void inicializar()}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-3 font-semibold text-[var(--color-text-inverse)] transition hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            <RefreshCw className="h-4 w-4" />
            Volver a intentar
          </button>
        </div>
      </div>
    );
  }
  if (!catalogo) return null;

  const esTienda = catalogo.tipo_sitio === "tienda";
  const dashboardCards = esTienda ? [
    {
      icon: <PlusCircle className="h-5 w-5" />,
      label: "Acción",
      value: "Crear producto",
      subtext: "Añade un nuevo producto a tu tienda online",
      highlight: true,
      action: () => irA("/dashboard/agregar-producto"),
    },
    {
  icon: <PanelsTopLeft className="h-5 w-5" />,
  label: "Diseño",
  value: "Plantillas disponibles",
  subtext: "Explora los diseños y elige el estilo de tu tienda",
  highlight: false,
  action: () => irA("/dashboard/tienda-online#plantillas-disponibles"),
},
    {
      icon: <Tags className="h-5 w-5" />,
      label: "Categorías",
      value: categoriasCount,
      subtext: "Crea y organiza las categorías de tus productos",
      highlight: false,
      action: () => irA("/dashboard/categorias"),
    },
    {
      icon: <Package className="h-5 w-5" />,
      label: "Productos",
      value: productosCount,
      subtext: "Edita precios, fotografías, inventario y nombres",
      highlight: false,
      action: () => irA("/dashboard/productos"),
    },
    {
      icon: <QrCode className="h-5 w-5" />,
      label: "Código QR",
      value: "Activo",
      subtext: "Descarga tu código QR y comparte tu tienda",
      highlight: false,
      action: () => irA("/dashboard/qr"),
    },
    {
      icon: <Palette className="h-5 w-5" />,
      label: "Tienda online",
      value: "Personalizar",
      subtext: "Cambia los colores y el diseño de tu tienda",
      highlight: false,
      action: () => irA("/dashboard/tienda-online"),
    },
  ] : [];
  const cardClass =
    "group relative flex w-full cursor-pointer flex-col justify-between space-y-4 rounded-2xl p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]";
  const labelClass =
    "text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-secondary)]";
  return (
    <div className="w-full px-4 text-[var(--text-primary)] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6 md:space-y-10">
        <div className="relative">
          <PageHeader
            title="Panel de control"
            category="principal"
            icon={MenuSquare}
            showBackButton={false}
          >
            {!esTienda && (
              <Link href="/suscripcion/perfil-plus"
                className="ml-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600">
                <Crown size={18} aria-hidden="true" /> Perfil Plus
              </Link>
            )}
          </PageHeader>
          {esTienda && (
          <Link
            href="/suscripcion"
            className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-green-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 sm:absolute sm:right-0 sm:top-1/2 sm:mt-0 sm:-translate-y-1/2"
          >
            <Crown className="h-[18px] w-[18px]" aria-hidden="true" />
            Ver planes y precios
          </Link>
          )}
        </div>
        {esTienda && catalogo.slug && catalogo.slug !== "perfil" &&
          (!catalogo.dominio_enlace_publico || catalogo.dominio_enlace_publico === "catalagox.com") && (
          <aside className="flex flex-col gap-4 rounded-xl border border-emerald-600/40 bg-emerald-500/10 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="font-bold">Tu tienda también está en Linkes.bio</h2>
              <p className="mt-1 break-all text-sm font-semibold">
                {urlPublica(catalogo.slug, false, catalogo.formato_enlace_publico, "linkes.bio")}
              </p>
              <p className="mt-2 text-sm">Elige qué enlace compartir. Puedes seguir usando tus códigos QR impresos.</p>
            </div>
            <Link href="/dashboard/qr" className="shrink-0 rounded-lg bg-emerald-700 px-4 py-3 text-center text-sm font-bold text-white hover:bg-emerald-800">
              Ver nuevo enlace
            </Link>
          </aside>
        )}
        {!esTienda && (
          <section aria-labelledby="mi-pagina-titulo" className="card-dashboard rounded-2xl p-5">
            <h2 id="mi-pagina-titulo" className="text-xl font-bold">
              Mi página web
            </h2>
            <p className="mt-2 font-semibold">{catalogo.nombre}</p>
            {paginaPublicada && catalogo.slug && (
              <a href={urlPublica(catalogo.slug, true, catalogo.formato_enlace_publico, catalogo.dominio_enlace_publico)} target="_blank" rel="noopener noreferrer"
                className="mt-3 inline-flex rounded-xl border border-[var(--border-card)] px-4 py-2 text-sm font-semibold hover:bg-[var(--bg-card-hover)]">
                Ver página
              </a>
            )}
            {catalogo.slug && (
              <p className="mt-1 break-all text-sm text-[var(--text-secondary)]">
                {urlPublica(catalogo.slug, true, catalogo.formato_enlace_publico, catalogo.dominio_enlace_publico).replace("https://", "")}
              </p>
            )}
          </section>
        )}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {dashboardCards.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={card.action}
              className={`${cardClass} ${
                card.highlight ? "card-dashboard-highlight" : "card-dashboard"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <div
                  className={`shrink-0 rounded-xl p-2.5 transition-all duration-300 group-hover:scale-110 ${
                    card.highlight
                      ? "bg-[var(--color-primary-glow)] text-[var(--text-primary)]"
                      : "bg-[var(--bg-tertiary)] text-[var(--text-secondary)] group-hover:bg-[var(--border-soft)] group-hover:text-[var(--text-primary)]"
                  }`}
                >
                  {card.icon}
                </div>
                <span className={labelClass}>{card.label}</span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-[var(--text-primary)]">
                  {card.value}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {card.subtext}
                </p>
              </div>
            </button>
          ))}
          {!esTienda && (
            <Link href="/dashboard/plantillas" className={`${cardClass} card-dashboard`}>
              <div className="flex w-full items-center justify-between gap-3">
                <div className="rounded-xl bg-[var(--bg-tertiary)] p-2.5 text-[var(--text-secondary)]">
                  <PanelsTopLeft className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className={labelClass}>Diseño</span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-[var(--text-primary)]">Ver plantillas</h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Explora otros diseños para tu página.</p>
              </div>
            </Link>
          )}
          {!esTienda && (
            <Link href="/dashboard/editor" className={`${cardClass} card-dashboard`}>
              <div className="flex w-full items-center justify-between gap-3">
                <div className="rounded-xl bg-[var(--bg-tertiary)] p-2.5 text-[var(--text-secondary)]">
                  <Palette className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className={labelClass}>Edición</span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-[var(--text-primary)]">Editor de página</h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Personaliza el contenido, los enlaces y el diseño.</p>
              </div>
            </Link>
          )}
          {/* Tutorial de YouTube */}

          <a
            href="https://www.youtube.com/@Catalagox"
            target="_blank"
            rel="noopener noreferrer"
            className={`${cardClass} card-dashboard`}
          >
            <div className="flex w-full items-center justify-between gap-3">
              <div className="shrink-0 rounded-xl bg-red-500/10 p-2.5 text-red-600 transition-all duration-300 group-hover:scale-110 group-hover:bg-red-500/20">
                <Play className="h-5 w-5" />
              </div>
              <span className={labelClass}>Tutoriales</span>
            </div>
            <div>
              <h3 className="text-xl font-bold text-[var(--text-primary)]">
                Ver videos
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Aprende a configurar tu sitio con nuestros tutoriales
              </p>
            </div>
          </a>

          {esTienda && (
          <a
            href={urlPublica(catalogo.slug, false, catalogo.formato_enlace_publico, catalogo.dominio_enlace_publico)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${cardClass} card-dashboard-highlight`}
          >
            <div className="flex w-full items-center justify-between gap-3">
              <div className="shrink-0 rounded-xl bg-[var(--color-primary-glow)] p-2.5 text-[var(--text-primary)] transition-all duration-300 group-hover:scale-110">
                <Globe className="h-5 w-5" />
              </div>
              <span className={labelClass}>Tienda pública</span>
            </div>
            <div>
              <h3 className="text-xl font-bold text-[var(--text-primary)]">
                Ver online
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Mira cómo ven tu tienda online los clientes
              </p>
            </div>
          </a>
          )}
        </div>
      </div>
    </div>
  );
}
