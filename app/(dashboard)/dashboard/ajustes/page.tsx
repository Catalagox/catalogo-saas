"use client";
import { elegirSitio, leerTipoActivo } from "@/lib/sitios/seleccion";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { PageHeader } from "@/components/dashboard/PageHeader";
import Link from "next/link";
import SelectorPaises from "@/components/ui/SelectorPaises";
import { isCountryCode } from "@/lib/countries";
import SelectorTema from "@/components/dashboard/principal/SelectorTema";
import { ArrowRight, Globe2, Settings } from "lucide-react";
// Importación de subcomponentes visuales
import FormNombreMenu from "@/components/dashboard/ajustes/FormNombreMenu";
import FormContacto from "@/components/dashboard/ajustes/FormContacto";
import FormPassword from "@/components/dashboard/ajustes/FormPassword";
import BotonSuscripcionPortal from "@/components/dashboard/ajustes/BotonSuscripcionPortal";
export default function AjustesPage() {
  const router = useRouter();
  const [paisGuardado, setPaisGuardado] = useState("");
  const [guardandoPais, setGuardandoPais] = useState(false);
  const [estadoPais, setEstadoPais] = useState<"guardado" | "error" | null>(null);
  const [esPagina, setEsPagina] = useState(false);
  const [sitioId, setSitioId] = useState<string | null>(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [email, setEmail] = useState("");
  const [nombreMenu, setNombreMenu] = useState("");
  const [password, setPassword] = useState("");
  // PAÍS DE REGISTRO
  const [paisCode, setPaisCode] = useState("PE"); // 👈 NUEVO: Estado maestro inicializado por defecto
  // CONTACTO Y PAÍS
  const [whatsapp, setWhatsapp] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    cargarDatos();
  }, []);
  const cargarDatos = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) { setErrorCarga(true); setLoading(false); return; }
    setEmail(user.email || "");
    const { data: sitios, error } = await supabase
      .from("catalogos")
      .select(
        `
        id,
        nombre,
        slug,
        whatsapp,
        tipo_sitio,
        pago_inicial_pendiente,
        pais_code  
      `,
      )
      .eq("user_id", user.id);
    const data = elegirSitio(sitios, leerTipoActivo());
    if (error || !data) setErrorCarga(true);
    if (data) {
      setSitioId(data.id);
      setEsPagina(data.tipo_sitio === "pagina_web");
      setNombreMenu(data.nombre || "");
      setWhatsapp(data.whatsapp || "");
      const codigo = data.pais_code?.trim().toUpperCase() ?? "";
      const paisValido = isCountryCode(codigo) ? codigo : "";
      setPaisGuardado(paisValido);
      setPaisCode(data.tipo_sitio === "pagina_web" ? paisValido : data.pais_code || "PE");
    }
    setLoading(false);
  };
  // GENERAR SLUG
  const generarSlug = (texto: string) => {
    return texto
      .toLowerCase()
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  };
  // GUARDAR NOMBRE Y SLUG
  const guardarNombreMenu = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !sitioId) return;
    const slug = generarSlug(nombreMenu);
    const { error } = await supabase
      .from("catalogos")
      .update({
        nombre: nombreMenu,
        slug,
      })
      .eq("user_id", user.id)
      .eq("id", sitioId)
      .select("id")
      .single();
    if (error) {
      if (error.message.includes("catalogos_slug_key")) {
        alert("Esa URL ya está en uso");
      } else {
        alert("Error al actualizar");
      }
      return;
    }
    alert("Nombre y URL actualizados");
  };
  // GUARDAR CONTACTO Y PAÍS
  const guardarContacto = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !sitioId) throw new Error("Recarga los ajustes e inicia sesión nuevamente.");
    const whatsappLimpio = whatsapp.replace(/\D/g, "");
    const { error } = await supabase
      .from("catalogos")
      .update({
        whatsapp: whatsappLimpio,
        pais_code: paisCode, // 👈 NUEVO: Guardamos el código de país en Supabase
      })
      .eq("user_id", user.id)
      .eq("id", sitioId)
      .select("id")
      .single();
    if (error) {
      throw error;
    } else {
      alert("Contacto y configuración de moneda actualizados correctamente");
    }
  };
  async function guardarPaisPagina(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!sitioId || guardandoPais || paisCode === paisGuardado || !isCountryCode(paisCode)) return;
    setGuardandoPais(true);
    setEstadoPais(null);
    try {
      const { data: { user }, error: errorSesion } = await supabase.auth.getUser();
      if (errorSesion || !user) throw new Error("Sesión no disponible");
      const { error } = await supabase
        .from("catalogos")
        .update({ pais_code: paisCode })
        .eq("user_id", user.id)
        .eq("tipo_sitio", "pagina_web")
        .eq("id", sitioId)
        .select("id")
        .single();
      if (error) throw error;
      setPaisGuardado(paisCode);
      setEstadoPais("guardado");
      router.refresh();
    } catch {
      setEstadoPais("error");
    } finally {
      setGuardandoPais(false);
    }
  }

  // CAMBIAR PASSWORD
  const cambiarPassword = async () => {
    if (!password) return;
    const { error } = await supabase.auth.updateUser({
      password,
    });
    if (error) {
      alert("Error al cambiar contraseña");
    } else {
      alert("Contraseña actualizada");
      setPassword("");
    }
  };
  if (errorCarga) {
    return <p role="alert" className="mx-auto max-w-2xl p-6">No pudimos cargar los ajustes. Recarga la página para intentarlo de nuevo.</p>;
  }
  // 🔄 LOADING (SKELETON PÁGINA AJUSTES)
  if (loading) {
    return (
      <div className="w-full max-w-6xl mx-auto py-2 space-y-8 animate-pulse">
        {/* 🟢 HEADER SKELETON (PageHeader) */}
        <div className="flex items-center justify-between py-4 border-b border-[var(--border-card)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-card)]" />
            <div className="space-y-2">
              <div className="h-3 w-20 rounded bg-white/10" />
              <div className="h-6 w-48 rounded-lg bg-white/10" />
            </div>
          </div>
          <div className="h-9 w-20 rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)]" />
        </div>
        {/* 🟢 CONTENEDOR DE SECCIONES (MAX-W-2XL) */}
        <div className="grid min-w-0 gap-5 lg:grid-cols-2 items-start">
          {/* Section 1: FormNombreMenu */}
          <div className="bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl p-6 space-y-4">
            <div className="h-5 w-40 rounded bg-white/10 mb-2" />
            <div className="space-y-2">
              <div className="h-3 w-24 rounded bg-white/10" />
              <div className="h-11 w-full rounded-xl bg-white/5 border border-[var(--border-card)]" />
            </div>
            <div className="h-10 w-28 rounded-xl bg-[var(--color-primary)]/20 border border-[var(--color-primary)]/30 ml-auto" />
          </div>
          {/* Section 3: FormContacto */}
          <div className="bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl p-6 space-y-4">
            <div className="h-5 w-48 rounded bg-white/10 mb-2" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 w-20 rounded bg-white/10" />
                  <div className="h-11 w-full rounded-xl bg-white/5 border border-[var(--border-card)]" />
                </div>
              ))}
            </div>
            <div className="h-10 w-28 rounded-xl bg-[var(--color-primary)]/20 border border-[var(--color-primary)]/30 ml-auto" />
          </div>
          {/* Section 4: Cuenta & Suscripción */}
          <div className="bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl p-6 space-y-6">
            <div className="h-5 w-24 rounded bg-white/10" />
            <div className="space-y-2">
              <div className="h-3 w-32 rounded bg-white/10" />
              <div className="h-11 w-full rounded-lg bg-white/5 border border-[var(--border-card)]" />
            </div>
            <div className="border-t border-[var(--border-card)] pt-4 space-y-3">
              <div className="h-4 w-40 rounded bg-white/10" />
              <div className="h-10 w-44 rounded-xl bg-white/5 border border-[var(--border-card)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="w-full max-w-6xl mx-auto py-2 space-y-8">
      {/* HEADER REUTILIZABLE */}
      <PageHeader
        title="Ajustes de la cuenta"
        category="Configuración"
        icon={Settings}
        showBackButton={true}
      />
      <div className="grid min-w-0 gap-5 lg:grid-cols-2 items-start">
        <Link href="/dashboard/preferencias-correo" className="block rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 sm:p-6"><h2 className="text-xl font-semibold text-[var(--text-primary)]">Preferencias de correo</h2><p className="mt-2 text-sm text-[var(--text-secondary)]">Decide si quieres recibir novedades, plantillas y ofertas de Linkes.bio.</p><span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[var(--text-primary)]">Gestionar preferencias <ArrowRight size={15}/></span></Link>
        <Link href="/privacidad#cookies" className="block rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 sm:p-6"><h2 className="text-xl font-semibold text-[var(--text-primary)]">Preferencias de cookies</h2><p className="mt-2 text-sm text-[var(--text-secondary)]">Controla la medición opcional de Google Analytics y Google Ads en este navegador.</p><span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[var(--text-primary)]">Gestionar preferencias <ArrowRight size={15}/></span></Link>
        <section id="apariencia" className="scroll-mt-24 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">Apariencia del panel</h2>
          <p className="mt-2 mb-5 text-sm text-[var(--text-secondary)]">Elige cómo quieres ver tu panel de control.</p>
          <div className="max-w-sm"><SelectorTema /></div>
        </section>
        {esPagina && (
          <section aria-labelledby="titulo-pais-pagina" className="space-y-4 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 sm:p-6">
            <h2 id="titulo-pais-pagina" className="text-xl font-semibold text-[var(--text-primary)]">País de tu página</h2>
            <p className="text-sm text-[var(--text-secondary)]">El editor usa este país para completar el prefijo de WhatsApp cuando escribes un número local.</p>
            <form onSubmit={guardarPaisPagina} className="max-w-sm space-y-3">
              <label className="block space-y-2 text-sm font-medium">
                <span>País</span>
                <SelectorPaises
                  value={paisCode}
                  onChange={(codigo) => {
                    setPaisCode(codigo);
                    setEstadoPais(null);
                  }}
                  disabled={guardandoPais}
                  required
                  showPlaceholder
                />
              </label>
              <button
                type="submit"
                disabled={guardandoPais || !paisCode || paisCode === paisGuardado}
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] disabled:opacity-50"
              >
                {guardandoPais ? "Guardando…" : "Guardar país"}
              </button>
              {estadoPais === "guardado" && <p role="status" className="text-sm">País actualizado.</p>}
              {estadoPais === "error" && <p role="alert" className="text-sm">No pudimos guardar el país. Inténtalo de nuevo.</p>}
            </form>
          </section>
        )}
        {!esPagina && (<>
        {/* DOMINIO PERSONALIZADO */}
        <Link
          href="/dashboard/ajustes/dominios"
          className="group block rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 transition hover:border-[var(--color-primary)]/50 hover:bg-[var(--bg-card-hover)] sm:p-6"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <Globe2 className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-[var(--text-primary)]">
                Dominio personalizado
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                Conecta tu propio dominio para que tus clientes encuentren tu
                tienda fácilmente.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[var(--text-secondary)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--color-primary)]" />
          </div>
        </Link>
        {/* NOMBRE DEL MENÚ */}
        <FormNombreMenu
          nombreMenu={nombreMenu}
          setNombreMenu={setNombreMenu}
          generarSlug={generarSlug}
          guardarNombreMenu={guardarNombreMenu}
        />
        {/* CONTACTO Y PAÍS */}
        <FormContacto
          paisCode={paisCode}
          setPaisCode={setPaisCode}
          whatsapp={whatsapp}
          setWhatsapp={setWhatsapp}
          guardarContacto={guardarContacto}
        />
        </>)}
        {/* PASSWORD */}
        <FormPassword
          password={password}
          setPassword={setPassword}
          cambiarPassword={cambiarPassword}
        />
        {/* CUENTA */}
        <div id="cuenta" className="scroll-mt-24 bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl p-6 space-y-6">
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Cuenta
          </h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-[var(--text-secondary)] mb-1">
                Correo electrónico
              </p>
              <div className="bg-[var(--bg-tertiary)] border border-[var(--border-card)] rounded-lg p-3 text-sm text-[var(--text-primary)]">
                {email}
              </div>
            </div>
            {!esPagina && <div id="suscripcion" className="scroll-mt-24 border-t border-[var(--border-card)] pt-4">
              <p className="text-sm font-medium text-[var(--text-primary)] mb-2">
                Suscripción y Facturación
              </p>
              <BotonSuscripcionPortal />
            </div>}
          </div>
        </div>
      </div>
    </div>
  );
}
