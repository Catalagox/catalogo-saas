import { elegirSitio, tipoSitio } from "@/lib/sitios/seleccion";
import { tipoActivoServidor } from "@/lib/sitios/seleccion-servidor";
import RetomarAlta from "@/components/auth/RetomarAlta";
import LogoPanel from "@/components/dashboard/principal/LogoPanel";
import { rutaInterna } from "@/lib/auth/ruta-interna";
import { redirect } from "next/navigation";
import OnboardingForm from "@/components/auth/OnboardingForm";
import { createClient } from "@/lib/supabase/server";
import { isCountryCode } from "@/lib/countries";

interface OnboardingPageProps {
  searchParams: Promise<{
    next?: string;
    nuevo?: string;
  }>;
}

export default async function OnboardingPage({
  searchParams,
}: OnboardingPageProps) {
  const params = await searchParams;
  const nextPath = rutaInterna(params.next);
  const nuevoTipo = tipoSitio(params.nuevo);

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(
      `/auth?redirect=${encodeURIComponent(
        `/onboarding?next=${encodeURIComponent(nextPath)}${nuevoTipo ? "&nuevo="+nuevoTipo : ""}`,
      )}`,
    );
  }

  const { data: sitios, error: errorCatalogo } = await supabase
    .from("catalogos")
    .select("id,tipo_sitio,pago_inicial_pendiente")
    .eq("user_id", user.id);
  const catalogo = elegirSitio(sitios,await tipoActivoServidor());

  if (errorCatalogo) throw new Error("No pudimos consultar tu sitio. Inténtalo de nuevo.");
  if (catalogo) {
    const permiso = await supabase.rpc("linkes_multisitio_activo");
    const multisitio = !permiso.error && permiso.data === true;
    const existente = nuevoTipo && sitios?.find(s=>s.tipo_sitio===nuevoTipo);
    if (nuevoTipo && existente) redirect(existente.pago_inicial_pendiente ? "/suscripcion" : "/dashboard/sitios");
    if (nuevoTipo && !multisitio) redirect("/dashboard/sitios");
    if (!nuevoTipo && catalogo.pago_inicial_pendiente) {
      if (multisitio || (sitios?.length ?? 0)>1) redirect("/dashboard/sitios");
      return <RetomarAlta />;
    }
    if (!nuevoTipo) redirect(nextPath);
  }

  const metadataCountry =
    typeof user.user_metadata?.pais_code === "string"
      ? user.user_metadata.pais_code.toUpperCase()
      : "";

  const initialCountryCode = isCountryCode(metadataCountry)
    ? metadataCountry
    : "";


  return (
    <>
    <div className="flex flex-wrap items-center justify-center gap-3 bg-white px-3 py-3"><LogoPanel size="md" linkes /><a href="https://linkes.bio/dashboard/preferencias-correo" className="text-xs text-slate-600 underline">Preferencias de correo</a></div>
    <OnboardingForm
      initialCountryCode={initialCountryCode}
      nextPath={nextPath}
      nuevoTipo={nuevoTipo ?? undefined}
    />
    </>
  );
}
