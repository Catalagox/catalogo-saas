import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { cuentaPerfil } from "@/lib/perfil-plus/servidor";
import AccionesPerfilPlus from "@/components/marketing/suscripcion/AccionesPerfilPlus";

export default async function PlanesPerfilPlus() {
  const cuenta = await cuentaPerfil();
  if (!cuenta) redirect("/dashboard");

  return (
    <section className="min-h-screen bg-gradient-to-b from-emerald-50/60 via-white to-white px-5 py-8 text-slate-900 md:px-8 md:py-12">
      <div className="mx-auto max-w-5xl">
        <Link href="/dashboard/perfil-plus" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
          <ArrowLeft size={18} aria-hidden="true" /> Volver a mi panel
        </Link>
        <header className="mx-auto mb-10 mt-8 max-w-2xl text-center">
          <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{cuenta.activo ? "Tu suscripción a Perfil Plus" : "Elige tu plan de Perfil Plus"}</h1>
          <p className="mt-3 text-slate-600">Personaliza tu perfil y consulta tus visitas y clics.</p>
        </header>
        <AccionesPerfilPlus activo={cuenta.activo} tieneCliente={Boolean(cuenta.plan?.stripe_customer_id)} />
      </div>
    </section>
  );
}
