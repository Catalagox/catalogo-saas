import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { cuentaPerfil } from "@/lib/perfil-plus/servidor";
import AccionesPerfilPlus from "@/components/marketing/suscripcion/AccionesPerfilPlus";

export default async function PlanesPerfilPlus() {
  const cuenta = await cuentaPerfil();
  if (!cuenta) {
    const supabase = await createClient();
    const {data:{user}} = await supabase.auth.getUser();
    if (user) {
      const permiso = await supabase.rpc("linkes_multisitio_activo");
      if (!permiso.error && permiso.data === true) redirect("/onboarding?nuevo=pagina_web&next=%2Fsuscripcion%2Fperfil-plus");
    }
    redirect("/dashboard");
  }

  return <AccionesPerfilPlus activo={cuenta.activo} venceEl={cuenta.plan?.vence_el ?? undefined} ahora={Date.now()} tieneCliente={Boolean(cuenta.plan?.stripe_customer_id)} />;
}
