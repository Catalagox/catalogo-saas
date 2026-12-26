import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { hostMarketing, usuarioMarketing } from "@/lib/marketing/servidor";
import { PREFERENCIAS, VERSION_CONSENTIMIENTO } from "@/lib/marketing/modelo";
import Preferencias from "@/components/marketing-correo/Preferencias";

export const dynamic = "force-dynamic";
export const metadata = {title:"Preferencias de correo · Linkes.bio",robots:{index:false,follow:false}};
export default async function PreferenciasCorreo() {
  if (!hostMarketing((await headers()).get("host"))) notFound();
  const user = await usuarioMarketing();
  if (!user) redirect("/auth?redirect="+encodeURIComponent(PREFERENCIAS));
  const r = user.email && user.email_confirmed_at
    ? await createAdminClient().from("linkes_marketing_preferencias").select("email,acepta,version_texto").eq("user_id",user.id).maybeSingle()
    : null;
  return <main className="min-h-screen bg-[#0c110e] px-4 py-12 text-white">
    <section className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-[#151c17] p-6 sm:p-9">
      <Link href="/dashboard" className="text-sm text-zinc-400 hover:text-white">← Volver a mi cuenta</Link>
      <h1 className="mb-5 mt-6 text-3xl font-bold">Preferencias de correo</h1>
      {!r ? <p role="alert">Necesitas tener un correo verificado para configurar esta opción.</p> :
        r.error ? <p role="alert">No se pudieron cargar las preferencias. Intenta nuevamente o escribe a contacto@linkes.bio.</p> :
        <Preferencias inicial={r.data?.acepta===true && r.data.email===user.email?.trim().toLowerCase() && r.data.version_texto===VERSION_CONSENTIMIENTO}/>}
      <Link href="/privacidad" className="mt-6 block text-sm text-emerald-300 underline">Política de privacidad</Link>
    </section>
  </main>;
}
