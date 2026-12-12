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
  }>;
}

export default async function OnboardingPage({
  searchParams,
}: OnboardingPageProps) {
  const params = await searchParams;
  const nextPath = rutaInterna(params.next);

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(
      `/auth?redirect=${encodeURIComponent(
        `/onboarding?next=${encodeURIComponent(nextPath)}`,
      )}`,
    );
  }

  const { data: catalogo, error: errorCatalogo } = await supabase
    .from("catalogos")
    .select("id, pago_inicial_pendiente")
    .eq("user_id", user.id)
    .maybeSingle();

  if (errorCatalogo) throw new Error("No pudimos consultar tu sitio. Inténtalo de nuevo.");
  if (catalogo?.pago_inicial_pendiente) return <RetomarAlta />;
  if (catalogo) redirect(nextPath);

  const metadataCountry =
    typeof user.user_metadata?.pais_code === "string"
      ? user.user_metadata.pais_code.toUpperCase()
      : "";

  const initialCountryCode = isCountryCode(metadataCountry)
    ? metadataCountry
    : "";

  const linkes = new URL(nextPath, "https://www.catalagox.com").searchParams.get("origen") === "linkes";
  return (
    <>
    {linkes && <div className="flex justify-center bg-white py-3"><LogoPanel size="md" linkes /></div>}
    <OnboardingForm
      initialCountryCode={initialCountryCode}
      nextPath={nextPath}
    />
    </>
  );
}
