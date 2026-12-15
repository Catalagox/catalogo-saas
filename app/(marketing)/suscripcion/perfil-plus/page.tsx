import { redirect } from "next/navigation";
import { cuentaPerfil } from "@/lib/perfil-plus/servidor";
import AccionesPerfilPlus from "@/components/marketing/suscripcion/AccionesPerfilPlus";

export default async function PlanesPerfilPlus() {
  const cuenta = await cuentaPerfil();
  if (!cuenta) redirect("/dashboard");

  return <AccionesPerfilPlus activo={cuenta.activo} venceEl={cuenta.plan?.vence_el ?? undefined} ahora={Date.now()} tieneCliente={Boolean(cuenta.plan?.stripe_customer_id)} />;
}
