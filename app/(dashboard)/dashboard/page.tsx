"use client";
import { elegirSitio, leerTipoActivo } from "@/lib/sitios/seleccion";

import { urlCodigoQR, urlPublica } from "@/lib/sitios/direccion-publica";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import ResumenAnalitica from "@/components/dashboard/ResumenAnalitica";
import QRCode from "react-qr-code";
import ui from "./Inicio.module.css";
import {
  ArrowUpRight, Link2, Copy, Check, Pencil, Settings2,
  Package,
  Tags,
  QrCode,
  Palette,
  PanelsTopLeft,

  PlusCircle,
  Play,
  AlertCircle,
  RefreshCw,
  Crown,
  Layers,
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
  const [copia, estadoCopia] = useState("");
  useEffect(() => {
    if (!copia) return;
    const timer = setTimeout(() => estadoCopia(""), 3500);
    return () => clearTimeout(timer);
  }, [copia]);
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
      const { data: sitios, error: catalogoError } = await supabase
        .from("catalogos")
        .select("id, nombre, slug, created_at, plan_vence_el, tipo_sitio, pago_inicial_pendiente, formato_enlace_publico, dominio_enlace_publico")
        .eq("user_id", user.id);
      const catalogoData = elegirSitio(sitios, leerTipoActivo());

      if (catalogoError) throw catalogoError;
      if (!catalogoData) {
        router.replace("/onboarding?next=%2Fdashboard");
        return;
      }

      setCatalogo(catalogoData);
      if (catalogoData.tipo_sitio === "pagina_web") {
        const { data: publicacion, error: errorPublicacion } = catalogoData.slug
          ? await supabase.rpc("obtener_bloques_publicados", { p_slug: catalogoData.slug }).maybeSingle()
          : { data: null, error: null };
        if (errorPublicacion) throw errorPublicacion;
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
  action: () => irA("/dashboard/plantillas"),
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
  const url = catalogo.slug ? urlPublica(catalogo.slug, !esTienda, catalogo.formato_enlace_publico, catalogo.dominio_enlace_publico) : "";
  const visible = Boolean(url && (esTienda || paginaPublicada));
  const accesos = [
    {nombre:"Plantillas", texto:"Explora otros diseños", icono:PanelsTopLeft, ruta:"/dashboard/plantillas"},
    {nombre:visible ? "Enlace y QR" : "Ajustes", texto:visible ? "Comparte tu página" : "Configura tu perfil", icono:visible ? Link2 : Settings2, ruta:visible ? "/dashboard/qr" : "/dashboard/ajustes"},
    {nombre:"Tutoriales", texto:"Aprende con videos", icono:Play, ruta:"https://www.youtube.com/@Catalagox"},
  ];
  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      estadoCopia("Copiado");
    } catch { estadoCopia("Selecciona la dirección para copiarla manualmente."); }
  }
  return (
    <div className={ui.panel}>
      <header className={ui.top}>
        <div><h1>Mi panel</h1><p className={ui.subtitle}>Gestiona tu presencia digital desde un solo lugar.</p></div>
        <div className={ui.topActions}><Link href="/dashboard/sitios"><Layers size={17}/> Mis sitios</Link><Link href={esTienda ? "/suscripcion" : "/suscripcion/perfil-plus"}><Crown size={17}/>Planes</Link></div>
      </header>
      <section className={ui.hero} aria-label="Mi sitio">
        <div className={ui.info}>
          <span className={ui.status}><i data-visible={visible}/>{esTienda ? "Tienda online" : visible ? "Página publicada" : "Sin publicar"}</span>
          <h2>{catalogo.nombre || catalogo.slug}</h2>
          {visible ? <div className={ui.link}><Link2 size={17}/><span>{url.replace("https://","")}</span></div> :
          <p>Personaliza tu página y pulsa Publicar para compartirla.</p>}
          <div className={ui.actions}>
            <Link href={esTienda ? "/dashboard/tienda-online/editor" : "/dashboard/editor"}><Pencil size={16}/>{esTienda ? "Editar tienda" : visible ? "Editar página" : "Continuar en el editor"}</Link>
            {visible && <>
              <button type="button" onClick={copiar}>{copia==="Copiado" ? <Check size={16}/> : <Copy size={16}/>}{copia==="Copiado" ? copia : "Copiar enlace"}</button>
              <a target="_blank" rel="noopener noreferrer" href={url}>{esTienda ? "Ver tienda" : "Ver página"}<ArrowUpRight size={17}/></a>
            </>}
          </div>
          <span role="status">{copia==="Copiado" ? <span className="sr-only">Enlace copiado</span> : copia}</span>
        </div>
        {visible && <Link href="/dashboard/qr" className={ui.qr} aria-label="Abrir enlace y código QR"><QRCode value={urlCodigoQR(url, !esTienda)} size={120} fgColor="#0a3227"/><span>Mi código QR</span></Link>}
      </section>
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

      <h2 className={ui.heading}>{esTienda ? "Gestiona tu tienda" : "Accesos rápidos"}</h2>
      <div className={ui.grid}>
        {esTienda ? <>
          {dashboardCards.map(card => <button key={card.label} type="button" onClick={card.action}>
            <span>{card.icon}</span><div><h3>{typeof card.value === "number" ? card.label+" · "+card.value : card.label==="Código QR" ? card.label : card.value}</h3><p>{card.subtext}</p></div><ArrowUpRight size={18}/>
          </button>)}
          <a href="https://www.youtube.com/@Catalagox" target="_blank" rel="noopener noreferrer"><span><Play size={20}/></span><div><h3>Tutoriales</h3><p>Aprende con videos</p></div><ArrowUpRight size={18}/></a>
        </> : accesos.map(({nombre,texto,icono:Icono,ruta}) =>
          <Link key={ruta} href={ruta} {...(ruta.startsWith("https:") ? {target:"_blank",rel:"noopener noreferrer"} : {})}>
            <span><Icono size={21}/></span><div><h3>{nombre}</h3><p>{texto}</p></div><ArrowUpRight size={18}/>
          </Link>)}
      </div>
      <ResumenAnalitica />
    </div>
  );
}
