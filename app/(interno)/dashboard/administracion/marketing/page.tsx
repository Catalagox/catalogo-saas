import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { administradorMarketing, configurarPrueba, hostMarketing } from "@/lib/marketing/servidor";
import { type Borrador, type Resumen, type Prueba } from "@/lib/marketing/modelo";
import PanelMarketing from "@/components/marketing-correo/PanelMarketing";

export const dynamic="force-dynamic";
export const metadata={title:"Marketing · Administración Linkes.bio",robots:{index:false,follow:false}};
export default async function MarketingPage() {
  if (!hostMarketing((await headers()).get("host")) || !await administradorMarketing()) notFound();
  const db=createAdminClient();
  const [resumen,borradores,pruebas]=await Promise.all([
    db.rpc("linkes_marketing_resumen_v1"),
    db.from("linkes_marketing_borradores").select("id,nombre,asunto,titular,mensaje,boton,segmento,actualizado_el").order("actualizado_el",{ascending:false}).limit(100),
    db.from("linkes_marketing_pruebas").select("id,borrador_id,asunto,estado,creado_el,resend_id").order("creado_el",{ascending:false}).limit(30)
  ]);
  if (resumen.error || !resumen.data || borradores.error || pruebas.error)
    return <main className="min-h-screen bg-[#090d0c] p-8 text-white"><Link href="/dashboard/administracion">← Administración</Link><h1 className="mt-8 text-2xl font-bold">Marketing aún no está instalado</h1><p className="mt-3 text-zinc-300">Ejecuta la migración SQL de marketing en Supabase y vuelve a cargar esta página.</p></main>;
  const config=configurarPrueba();
  return <PanelMarketing resumen={resumen.data as Resumen} borradores={(borradores.data||[]) as Borrador[]} pruebas={(pruebas.data||[]) as Prueba[]} destinoPrueba={config?.email||null}/>;
}
