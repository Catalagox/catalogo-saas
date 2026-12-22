"use client";
import SantaVolando from "@/components/navidad/SantaVolando";
import { useEffect, useState, type ReactNode } from "react";

import { elegirSitio, leerTipoActivo, guardarTipoActivo, tipoDeRuta, tipoSitio } from "@/lib/sitios/seleccion";
import { marcaPanel } from "@/lib/sitios/acceso-linkes";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import Sidebar from "@/components/dashboard/principal/Sidebar";
import LogoPanel from "@/components/dashboard/principal/LogoPanel";
import { InstalarAppBanner } from "@/components/dashboard/InstalarAppBanner";
import PedidosNotificacionesProvider from "@/components/dashboard/pedidos/PedidosNotificaciones";
import { NuevoEditorTiendaBanner } from "@/components/dashboard/NuevoEditorTiendaBanner";
interface DashboardLayoutProps {
  children: ReactNode;
}
type Tema = "light" | "dark" | "system";
type TemaAplicado = "light" | "dark";
const STORAGE_KEY = "catalogox-dashboard-theme";
const EVENT_NAME = "catalogox-dashboard-theme-change";
const RUTA_EDITOR = "/dashboard/tienda-online/editor";
function esTema(value: unknown): value is Tema {
  return value === "light" || value === "dark" || value === "system";
}
export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState("");
  const [open, setOpen] = useState(false);
  const [estadoPlan, setEstadoPlan] = useState<{ nombrePlan?: string; planVenceEl: string | null; subscriptionStatus: string | null; accesoGratisVenceEl: string | null } | null>(null);
  const [linkes, setLinkes] = useState(false);
  const [perfilPlusActivo, setPerfilPlusActivo] = useState(false);
  const [nombreSitio, setNombreSitio] = useState("");
  const [sitioBloqueado, setSitioBloqueado] = useState(false);
  const [catalogoId, setCatalogoId] = useState<string | null>(null);
  const [temaAplicado, setTemaAplicado] =
    useState<TemaAplicado>("light");
  const esEditor =
    pathname === "/dashboard/editor" ||
    (Boolean(catalogoId) && (pathname === RUTA_EDITOR ||
    pathname.startsWith(`${RUTA_EDITOR}/`)));
  // Mantiene el tema también durante la carga y dentro del editor.
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    let preferencia: Tema = "light";
    const aplicar = () => {
      setTemaAplicado(
        preferencia === "system"
          ? media.matches
            ? "dark"
            : "light"
          : preferencia,
      );
    };
    const leerPreferencia = () => {
      try {
        const guardado = localStorage.getItem(STORAGE_KEY);
        preferencia = esTema(guardado) ? guardado : "light";
      } catch {
        preferencia = "light";
      }
      aplicar();
    };
    const cambiarPreferencia = (event: Event) => {
      const valor = (event as CustomEvent<unknown>).detail;
      if (esTema(valor)) {
        preferencia = valor;
        aplicar();
      }
    };
    const sincronizarAlmacenamiento = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        leerPreferencia();
      }
    };
    leerPreferencia();
    media.addEventListener("change", aplicar);
    window.addEventListener(EVENT_NAME, cambiarPreferencia);
    window.addEventListener("storage", sincronizarAlmacenamiento);
    return () => {
      media.removeEventListener("change", aplicar);
      window.removeEventListener(EVENT_NAME, cambiarPreferencia);
      window.removeEventListener("storage", sincronizarAlmacenamiento);
    };
  }, []);
  // Cierra el menú al cambiar de página.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  // Cierra el menú móvil cuando se pasa a escritorio.
  useEffect(() => {
    const escritorio = window.matchMedia("(min-width: 1024px)");
    const comprobarPantalla = () => {
      if (escritorio.matches) setOpen(false);
    };
    comprobarPantalla();
    escritorio.addEventListener("change", comprobarPantalla);
    return () => {
      escritorio.removeEventListener("change", comprobarPantalla);
    };
  }, []);
  // En el editor se desplazan sus paneles, no la página de fondo.
  useEffect(() => {
    if (!open && !(esEditor)) return;
    const overflowBodyAnterior = document.body.style.overflow;
    const overflowHtmlAnterior = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const cerrarConEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.body.style.overflow = overflowBodyAnterior;
      document.documentElement.style.overflow = overflowHtmlAnterior;
      window.removeEventListener("keydown", cerrarConEscape);
    };
  }, [open, esEditor, catalogoId]);
  // Conserva la comprobación de usuario, tienda y suscripción.
  useEffect(() => {
    let active = true;
    const checkUser = async () => {
      try {
        setAccessError("");
        setLoading(true);
        const params = new URLSearchParams(window.location.search);
        const regresoDelPago = params.get("success") === "true";
        if (regresoDelPago) {
          router.refresh();
          const url = new URL(window.location.href);
          url.searchParams.delete("success");
          window.history.replaceState(
            window.history.state,
            document.title,
            `${url.pathname}${url.search}${url.hash}`,
          );
        }
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();
        if (!active) return;
        if (userError || !user) {
          router.replace("/auth?redirect=%2Fdashboard");
          return;
        }
        const preferido = regresoDelPago ? "tienda" : tipoDeRuta(pathname) ?? leerTipoActivo();
        const consultarCatalogo = async () => {
          const resultado = await supabase
          .from("catalogos")
          .select("id, nombre, tipo_sitio, dominio_enlace_publico, suscripcion_activa, plan_vence_el, subscription_status, pago_inicial_pendiente, plan_tipo")
          .eq("user_id", user.id);
          return { data: elegirSitio(resultado.data, preferido), error: resultado.error, sitios: resultado.data ?? [] };
        };
        let resultado = await consultarCatalogo();
        for (let intento = 0; active && regresoDelPago && resultado.data?.pago_inicial_pendiente && intento < 6; intento++) {
          await new Promise<void>((resolver) => setTimeout(resolver, 1200));
          if (!active) return;
          resultado = await consultarCatalogo();
        }
        if (!active) return;
        const { data: catalogo, error: catalogoError } = resultado;
        if (catalogoError) throw catalogoError;
        if (!catalogo) {
          const plantillas = new URLSearchParams(window.location.search).get("plantillas");
          const siguiente = plantillas === "paginas" || plantillas === "tiendas"
            ? `/dashboard?plantillas=${plantillas}`
            : "/dashboard";
          router.replace(`/onboarding?next=${encodeURIComponent(siguiente)}`);
          return;
        }
        const obligatorio = tipoDeRuta(pathname);
        if (obligatorio && catalogo.tipo_sitio !== obligatorio) { router.replace("/dashboard/sitios"); return; }
        const tipoActual = tipoSitio(catalogo.tipo_sitio);
        setSitioBloqueado(false);
        if (tipoActual) guardarTipoActivo(tipoActual);
        setNombreSitio(catalogo.nombre || (tipoActual === "tienda" ? "Mi tienda" : "Mi perfil"));
        setPerfilPlusActivo(false);
        setLinkes(marcaPanel(catalogo.tipo_sitio, user.user_metadata?.marca_panel, catalogo.dominio_enlace_publico));
        const hayOtroSitio = resultado.sitios.some(s => s.id !== catalogo.id);
        const esMisSitios = pathname === "/dashboard/sitios";
        const mostrarMisSitios = () => {
          setSitioBloqueado(true);
          setCatalogoId(null);
          setEstadoPlan({ nombrePlan: catalogo.pago_inicial_pendiente ? "Pago pendiente" : "Plan inactivo", planVenceEl: catalogo.plan_vence_el, subscriptionStatus: catalogo.subscription_status, accesoGratisVenceEl: null });
          setLoading(false);
        };
        if (catalogo.pago_inicial_pendiente) {
          if (esMisSitios) { mostrarMisSitios(); return; }
          if (regresoDelPago) {
            setAccessError("Estamos esperando la confirmación de Stripe. Vuelve a comprobar el pago en unos segundos.");
            setLoading(false);
          } else {
            router.replace(hayOtroSitio ? "/dashboard/sitios" : "/onboarding");
          }
          return;
        }
        if (catalogo.tipo_sitio === "pagina_web") {
          let origen = user.user_metadata?.marca_panel;
          try {
            origen = origen || localStorage.getItem("marca-panel:" + catalogo.id);
          } catch { /* Usar la marca de la cuenta. */ }
          setLinkes(marcaPanel(catalogo.tipo_sitio, origen, catalogo.dominio_enlace_publico));
          const { data: plan } = await supabase.from("perfil_plus_acceso").select("vence_el")
            .eq("catalogo_id", catalogo.id).maybeSingle();
          if (!active) return;
          setPerfilPlusActivo(Boolean(plan?.vence_el && Date.parse(plan.vence_el) > Date.now()));
          setCatalogoId(null);
          setEstadoPlan(null);
          setLoading(false);
          return;
        }
        const { data: accesoGratis, error: accesoGratisError } =
          await supabase
            .from("accesos_gratis")
            .select("vence_el")
            .eq("catalogo_id", catalogo.id)
            .maybeSingle();
        if (!active) return;
        if (accesoGratisError) throw accesoGratisError;
        const ahora = Date.now();
        const promocionValida =
          accesoGratis?.vence_el != null &&
          new Date(accesoGratis.vence_el).getTime() > ahora;
        const trialValido =
          catalogo.plan_vence_el != null &&
          new Date(catalogo.plan_vence_el).getTime() > ahora;
        const stripeActivo =
          catalogo.subscription_status === "active" ||
          catalogo.subscription_status === "trialing";
        const stripeEnProblema =
          catalogo.subscription_status === "past_due" ||
          catalogo.subscription_status === "canceled";
        if (
          !promocionValida &&
          (stripeEnProblema || (!stripeActivo && !trialValido))
        ) {
          if (esMisSitios) { mostrarMisSitios(); return; }
          router.replace(hayOtroSitio ? "/dashboard/sitios" : "/suscripcion");
          return;
        }
        setEstadoPlan({ nombrePlan: catalogo.plan_tipo === "basic" ? "Tienda Basic" : catalogo.plan_tipo === "pro" ? "Tienda Pro" : undefined, planVenceEl: catalogo.plan_vence_el, subscriptionStatus: catalogo.subscription_status, accesoGratisVenceEl: accesoGratis?.vence_el ?? null });
        setCatalogoId(catalogo.id);
        setLoading(false);
      } catch (error) {
        console.error("Error verificando el acceso al dashboard:", error);
        if (active) {
          setAccessError(
            "No pudimos verificar el acceso al panel. Revisa tu conexión e inténtalo nuevamente.",
          );
          setLoading(false);
        }
      }
    };
    void checkUser();
    return () => {
      active = false;
    };
  }, [router, pathname]);
  useEffect(() => {
    if (!linkes) return;
    const anterior = document.title;
    const titulo = pathname === "/dashboard/editor" ? "Editor de página" : "Mi panel";
    document.title = titulo + " | Linkes.bio";
    return () => {
      if (document.title === titulo + " | Linkes.bio") document.title = anterior;
    };
  }, [linkes, pathname]);
  if (loading) {
    return (
      <div
        data-theme={esEditor ? "dark" : temaAplicado}
      data-editor={esEditor || undefined}
        className="dashboard-theme fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[var(--bg-main)] text-[var(--text-primary)]"
      >
        <div className="flex flex-col items-center gap-6">
          <div
            role="status"
            aria-label="Cargando panel de control"
            className="h-1 w-32 overflow-hidden rounded-full bg-[var(--border-card)] sm:w-40"
          >
            <div className="h-full w-full animate-pulse bg-[var(--color-primary)]" />
          </div>
        </div>
      </div>
    );
  }
  if (accessError) {
    return (
      <div
        data-theme={esEditor ? "dark" : temaAplicado}
      data-editor={esEditor || undefined}
        className="dashboard-theme fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--bg-main)] px-4 text-[var(--text-primary)]"
      >
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 text-center shadow-2xl">
          <h1 className="text-xl font-bold">
            No pudimos cargar el panel
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {accessError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-[var(--color-primary)] px-6 py-3 font-semibold text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            Intentar nuevamente
          </button>
        </div>
      </div>
    );
  }
  const contenido =
    catalogoId ||
    pathname === "/dashboard" ||
    pathname === "/dashboard/" ||
    pathname === "/dashboard/editor" ||
    pathname === "/dashboard/qr" ||
    pathname === "/dashboard/ajustes" ||
    pathname === "/dashboard/plantillas" ||
    pathname === "/dashboard/sitios" ||
    pathname === "/dashboard/perfil-plus" ||
    pathname === "/dashboard/estadistica" ? (
      children
    ) : (
      <div className="space-y-4">
        <p>Esta sección requiere una tienda online.</p>
        <Link href="/dashboard" className="font-semibold underline">
          Volver al panel
        </Link>
      </div>
    );

  const interfaz = (
    <>

      {!esEditor && <SantaVolando decoracion="panel" />}
      {!esEditor && catalogoId && <NuevoEditorTiendaBanner />}
      {esEditor ? (
        <main className="h-full min-h-0 w-full flex-1 overflow-hidden">
          {contenido}
        </main>
      ) : (
        <div className="flex min-h-dvh">
          {/* Sidebar de escritorio */}
          <aside className="sticky top-0 hidden h-dvh min-h-0 w-64 shrink-0 overflow-hidden border-r border-[var(--border-card)] lg:flex">
            <Sidebar sitioBloqueado={sitioBloqueado} nombreSitio={nombreSitio} linkes={linkes} estadoPlan={estadoPlan} tieneTienda={Boolean(catalogoId)} perfilPlusActivo={perfilPlusActivo} />
          </aside>
          {/* Menú móvil */}
          <div
            inert={!open}
            className={`fixed inset-0 z-50 overflow-hidden transition-[visibility] duration-300 lg:hidden ${
              open ? "visible" : "invisible"
            }`}
          >
            <button
              type="button"
              aria-label="Cerrar menú"
              className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${
                open ? "opacity-100" : "opacity-0"
              }`}
              onClick={() => setOpen(false)}
            />
            <aside
              id="dashboard-menu-movil"
              aria-label="Menú móvil del dashboard"
              className={`relative flex h-dvh min-h-0 w-72 max-w-[85vw] flex-col overflow-hidden border-r border-[var(--border-card)] bg-[var(--bg-secondary)] pb-[env(safe-area-inset-bottom)] shadow-2xl transition-transform duration-300 ease-in-out ${
                open ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              {/* Cabecera fija del menú */}
              <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-card)] px-4 py-4">
                <LogoPanel size="sm" linkes={linkes} />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar menú"
                  className="rounded-xl p-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              {/* Solo el nav interno del sidebar tiene scroll */}
              <div className="flex min-h-0 flex-1 overflow-hidden">
                <Sidebar sitioBloqueado={sitioBloqueado} nombreSitio={nombreSitio} linkes={linkes} estadoPlan={estadoPlan} tieneTienda={Boolean(catalogoId)} perfilPlusActivo={perfilPlusActivo} closeMenu={() => setOpen(false)} />
              </div>
            </aside>
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[var(--border-card)] bg-[var(--bg-main)] px-4 py-4 lg:hidden">
              <LogoPanel size="sm" linkes={linkes} />
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Abrir menú"
                aria-expanded={open}
                aria-controls="dashboard-menu-movil"
                className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-secondary)] p-2 text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                <Menu size={20} aria-hidden="true" />
              </button>
            </header>
            <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 md:p-6 lg:p-10">
              {catalogoId && <InstalarAppBanner />}
              {contenido}
            </main>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div
      data-theme={esEditor ? "dark" : temaAplicado}
      data-editor={esEditor || undefined}
      className={`dashboard-theme bg-[var(--bg-main)] text-[var(--text-primary)] ${
        esEditor
          ? "fixed inset-0 flex h-dvh min-h-0 w-full flex-col overflow-hidden"
          : "min-h-dvh"
      }`}
    >
      {catalogoId ? (
        <PedidosNotificacionesProvider catalogoId={catalogoId}>
          {interfaz}
        </PedidosNotificacionesProvider>
      ) : (
        interfaz
      )}
    </div>
  );
}