"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabaseClient";
import QRCode from "react-qr-code";
import { toPng } from "html-to-image";
import { PageHeader } from "@/components/dashboard/PageHeader";
import {
  Share2,
  Download,
  ExternalLink,
  Copy,
  Check,
  X,
  QrCode,
} from "lucide-react";

const rutasReservadas = new Set([
  "api", "auth", "categorias", "contacto", "crear-pagina-web", "dashboard",
  "demo-plantillas", "elegir-plantilla", "onboarding", "panel-web", "plantilla-demo",
  "preview-catalogo", "preview-editor", "privacidad", "sobre-nosotros", "suscripcion", "terminos",
]);

function normalizarDireccion(valor: string) {
  return valor.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function QRPage() {
  const [esPagina, setEsPagina] = useState(false);
  const [publicada, setPublicada] = useState(false);
  const [errorCarga, setErrorCarga] = useState(false);
  const [slug, setSlug] = useState<string | null>(null);
  const [nuevoSlug, setNuevoSlug] = useState("");
  const [guardandoSlug, setGuardandoSlug] = useState(false);
  const [avisoSlug, setAvisoSlug] = useState<{ texto: string; error: boolean } | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    cargarQR();
  }, []);

  const cargarQR = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) { setErrorCarga(true); return; }

    const { data, error } = await supabase
      .from("catalogos")
      .select("slug, tipo_sitio")
      .eq("user_id", user.id)
      .single();

    if (error || !data?.slug) {
      setErrorCarga(true);
      return;
    }

    const pagina = data.tipo_sitio === "pagina_web";
    if (pagina) {
      const { data: publicacion, error: errorPublicacion } = await supabase
        .rpc("obtener_bloques_publicados", { p_slug: data.slug }).maybeSingle();
      if (errorPublicacion) { setErrorCarga(true); return; }
      setPublicada(Boolean(publicacion));
    }
    setEsPagina(pagina);
    setSlug(data.slug);
    setNuevoSlug(data.slug);
  };

  async function guardarDireccion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!esPagina || !slug || guardandoSlug) return;
    const direccion = normalizarDireccion(nuevoSlug);
    if (direccion.length < 3 || direccion.length > 60 || rutasReservadas.has(direccion)) {
      setAvisoSlug({ texto: "Usa entre 3 y 60 caracteres y elige una dirección que no esté reservada.", error: true });
      return;
    }
    if (direccion === slug) {
      setNuevoSlug(slug);
      return;
    }
    if (publicada && !window.confirm("La dirección anterior y los códigos QR que apuntan a ella dejarán de llevar a tu página. ¿Cambiar la dirección?")) return;

    setGuardandoSlug(true);
    setAvisoSlug(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Tu sesión expiró. Inicia sesión nuevamente.");
      const { data, error } = await supabase.from("catalogos")
        .update({ slug: direccion })
        .eq("user_id", user.id)
        .eq("tipo_sitio", "pagina_web")
        .eq("slug", slug)
        .select("slug").maybeSingle();
      if (error?.code === "23505") throw new Error("Esa dirección ya está en uso. Prueba otra.");
      if (error || !data?.slug) throw new Error("No pudimos cambiar la dirección. Recarga la página e inténtalo de nuevo.");
      setSlug(data.slug);
      setNuevoSlug(data.slug);
      setCopiado(false);
      setAvisoSlug({ texto: "Dirección actualizada.", error: false });
    } catch (error) {
      setAvisoSlug({ texto: error instanceof Error ? error.message : "No pudimos cambiar la dirección.", error: true });
    } finally {
      setGuardandoSlug(false);
    }
  }

  const formularioDireccion = esPagina && slug && (
    <form onSubmit={guardarDireccion} className="mx-auto mb-6 mt-5 max-w-md space-y-3 rounded-xl border border-[var(--border-card)] p-4 text-left">
      <label htmlFor="direccion-pagina" className="block font-semibold">Cambiar dirección pública</label>
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-sm text-[var(--text-secondary)]">www.catalagox.com/</span>
        <input id="direccion-pagina" value={nuevoSlug} onChange={(evento) => { setNuevoSlug(evento.target.value); setAvisoSlug(null); }}
          maxLength={60} placeholder="mi-pagina" required disabled={guardandoSlug}
          className="min-w-0 flex-1 rounded-lg border border-[var(--border-card)] bg-[var(--bg-tertiary)] p-2" />
      </div>
      <p className="text-xs text-[var(--text-secondary)]">Puedes usar letras, números y guiones.</p>
      <button type="submit" disabled={guardandoSlug || normalizarDireccion(nuevoSlug) === slug}
        className="rounded-lg border border-[var(--border-card)] px-3 py-2 text-sm font-semibold disabled:opacity-50">
        {guardandoSlug ? "Guardando…" : "Guardar dirección"}
      </button>
      {avisoSlug && <p role={avisoSlug.error ? "alert" : "status"} className="text-sm">{avisoSlug.texto}</p>}
    </form>
  );

  if (errorCarga || (slug && esPagina && !publicada)) {
    return (
      <div className="mx-auto max-w-2xl px-4">
        <PageHeader title="Tu enlace" category="Difusión" icon={QrCode} showBackButton />
        <p>{errorCarga ? "No pudimos cargar tu enlace. Recarga la página para intentarlo de nuevo." : "Publica tu página para compartir el enlace y descargar su código QR."}</p>
        {!errorCarga && formularioDireccion}
        {!errorCarga && <a href="/dashboard/editor" className="mt-3 inline-block font-semibold underline">Abrir editor</a>}
      </div>
    );
  }

  // 🔄 LOADING (SKELETON PÁGINA QR)
  if (!slug) {
    return (
      <div className="max-w-2xl mx-auto px-4 relative animate-pulse">
        {/* 🟢 HEADER SKELETON (PageHeader) */}
        <div className="flex items-center justify-between py-4 border-b border-[var(--border-card)] mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-card)]" />
            <div className="space-y-2">
              <div className="h-3 w-16 rounded bg-white/10" />
              <div className="h-6 w-48 rounded-lg bg-white/10" />
            </div>
          </div>
          <div className="h-9 w-20 rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)]" />
        </div>

        {/* 🟢 TARJETA PRINCIPAL DEL QR */}
        <div className="bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl p-6 sm:p-8 text-center space-y-6">
          
          {/* Caja Blanca donde va el QR (Cuadrado de 220px aprox) */}
          <div className="bg-white/10 p-5 rounded-2xl w-fit mx-auto h-[260px] w-[260px] flex items-center justify-center">
            <div className="h-full w-full rounded-xl bg-white/10" />
          </div>

          {/* Subtítulo y Enlace */}
          <div className="space-y-2 max-w-md mx-auto">
            <div className="h-3 w-32 rounded bg-white/10 mx-auto" />
            <div className="h-11 w-full rounded-lg bg-white/5 border border-[var(--border-card)]" />
          </div>

          {/* Grid de 3 Botones (Compartir, Descargar, Ver catálogo) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg mx-auto w-full pt-2">
            <div className="h-12 w-full rounded-xl bg-[var(--color-primary)]/20 border border-[var(--color-primary)]/30" />
            <div className="h-12 w-full rounded-xl bg-white/5 border border-[var(--border-card)]" />
            <div className="h-12 w-full rounded-xl bg-white/5 border border-[var(--border-card)]" />
          </div>

        </div>
      </div>
    );
  }

  // ✅ URL LIMPIA DEL CATÁLOGO
  const urlMenu = esPagina
    ? new URL(`/${encodeURIComponent(slug)}`, window.location.origin).href
    : `https://catalagox.com/${slug}`;

  const textoCompartir =
    esPagina ? "¡Hola! Te invito a visitar mi página:" : "¡Hola! Te invito a ver nuestro catálogo digital actualizado aquí:";

  // 🛠️ CONTROL DE COMPARTIR PROFESIONAL (NATIVO EN MÓVIL / MODAL EN PC)
  const handleShare = async () => {
    // Detectamos si el navegador soporta compartir nativamente y si es un dispositivo móvil
    if (
      navigator.share &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    ) {
      try {
        await navigator.share({
          title: esPagina ? "Mi página" : "Mi Catálogo Digital",
          text: textoCompartir, // El mensaje va aquí
          url: urlMenu, // ✅ Forzamos la URL en su propiedad nativa para que WhatsApp genere la imagen
        });
      } catch (error) {
        console.error("Error al compartir nativo, abriendo modal...", error);
        setShowShareModal(true);
      }
    } else {
      // Si está en PC, abre el modal con los botones dedicados automáticamente
      setShowShareModal(true);
    }
  };

  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(urlMenu);
      setCopiado(true);
      setTimeout(() => {
        setCopiado(false);
      }, 2000);
    } catch (error) {
      console.error(error);
      alert("No se pudo copiar el enlace");
    }
  };

  const descargarQR = async () => {
    if (!qrRef.current) return;

    try {
      const dataUrl = await toPng(qrRef.current, {
        cacheBust: true,
        pixelRatio: 3,
      });

      const link = document.createElement("a");
      link.download = `qr-${slug}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("ERROR DESCARGANDO QR:", error);
      alert("Error al descargar QR");
    }
  };

  const shareLinks = {
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(
      `${textoCompartir}\n\n${urlMenu}`,
    )}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      urlMenu,
    )}`,
  };

  return (
    <div className="max-w-2xl mx-auto px-4 relative">
      <PageHeader
        title={esPagina ? "Tu enlace" : "Código QR y Enlace"}
        category="Difusión"
        icon={QrCode}
        showBackButton={true}
      />

      <div className="bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl p-6 sm:p-8 text-center shadow-sm">
        {/* QR */}
        <div className="bg-white p-5 rounded-2xl w-fit mx-auto mb-6 shadow-lg">
          <div ref={qrRef}>
            <QRCode
              value={urlMenu}
              size={220}
              bgColor="#ffffff"
              fgColor="#000000"
            />
          </div>
        </div>

        {formularioDireccion}

        {/* LINK */}
        <p className="text-sm text-[var(--text-secondary)] mb-2">
          {esPagina ? "Enlace de tu página" : "Link de tu catálogo"}
        </p>

        <p className="text-xs break-all bg-[var(--bg-tertiary)] border border-[var(--border-card)] text-[var(--text-secondary)] p-3 rounded-lg mb-6 max-w-md mx-auto">
          {urlMenu}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg mx-auto w-full">
          {esPagina && (
            <button type="button" onClick={copiarLink}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-card)] bg-[var(--bg-tertiary)] px-4 py-3 font-medium hover:bg-[var(--bg-card-hover)] sm:col-span-3">
              {copiado ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
              <span role="status">{copiado ? "Enlace copiado" : "Copiar enlace"}</span>
            </button>
          )}
          <button
            onClick={handleShare}
            className="flex items-center justify-center gap-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-text-inverse)] px-4 py-3 rounded-xl font-semibold transition shadow-sm w-full"
          >
            <Share2 size={18} />
            <span>Compartir</span>
          </button>

          <button
            onClick={descargarQR}
            className="flex items-center justify-center gap-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] border border-[var(--border-card)] px-4 py-3 rounded-xl font-medium transition w-full"
          >
            <Download size={18} />
            <span>Descargar</span>
          </button>

          <a
            href={urlMenu}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] border border-[var(--border-card)] px-4 py-3 rounded-xl font-medium transition w-full"
          >
            <ExternalLink size={18} />
            <span>{esPagina ? "Ver mi página" : "Ver catálogo"}</span>
          </a>
        </div>
      </div>

      {/* MODAL DE COMPARTIR */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-[var(--bg-card)] border border-[var(--border-card)] p-6 rounded-2xl max-w-sm w-full shadow-2xl relative text-center">
            <button
              onClick={() => setShowShareModal(false)}
              className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1 bg-[var(--bg-tertiary)] rounded-full transition"
            >
              <X size={16} />
            </button>

            <h3 className="text-lg font-bold text-[var(--text-primary)] mb-5">
              {esPagina ? "Compartir página" : "Compartir catálogo"}
            </h3>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <a
                href={shareLinks.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 p-3 rounded-xl border border-[var(--border-card)] hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition"
              >
                <span className="text-2xl">🟢</span>
                <span className="text-xs font-semibold">WhatsApp</span>
              </a>

              <a
                href={shareLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 p-3 rounded-xl border border-[var(--border-card)] hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition"
              >
                <span className="text-2xl">🔵</span>
                <span className="text-xs font-semibold">Facebook</span>
              </a>
            </div>

            <p className="text-xs text-[var(--text-secondary)] mb-4 text-left bg-[var(--bg-tertiary)] p-3 rounded-xl">
              💡 Para <b>Instagram</b> y <b>TikTok</b>, copia el enlace y pégalo
              directamente en tu biografía.
            </p>

            <button
              onClick={copiarLink}
              className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl font-semibold transition ${
                copiado
                  ? "bg-emerald-600 text-white"
                  : "bg-[var(--bg-tertiary)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] border border-[var(--border-card)]"
              }`}
            >
              {copiado ? <Check size={16} /> : <Copy size={16} />}
              {copiado ? "¡Copiado con éxito!" : "Copiar enlace"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
