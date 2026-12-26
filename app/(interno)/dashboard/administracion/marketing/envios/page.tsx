import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { administradorMarketing, hostMarketing } from "@/lib/marketing/servidor";
import { estadoEnvioReal } from "@/lib/marketing/campanas";
import { createAdminClient } from "@/lib/supabase/admin";
import EnviosMarketing, { type Candidato, type EstadoCampanas, type OpcionBorrador } from "@/components/marketing-correo/EnviosMarketing";
export const dynamic="force-dynamic";
export const metadata={title:"Envíos de marketing · Linkes.bio",robots:{index:false,follow:false}};
export default async function EnviosPage(){
 if(!hostMarketing((await headers()).get("host"))||!await administradorMarketing())notFound();
 const db=createAdminClient();
 const cfg=estadoEnvioReal();
 const [estado,candidatos,borradores]=await Promise.all([
  db.rpc("linkes_marketing_campanas_v2",{p_huella:cfg.huella}),
  db.rpc("linkes_marketing_candidatos_v2",{p_segmento:"sin_sitio"}).order("email").limit(500),
  db.from("linkes_marketing_borradores").select("id,nombre,asunto,segmento").order("actualizado_el",{ascending:false}).limit(100),
 ]);
 if(estado.error||!estado.data||candidatos.error||borradores.error)return <main className="min-h-screen bg-[#090d0c] p-8 text-white"><Link href="/dashboard/administracion/marketing">← Marketing</Link><h1 className="mt-5 text-xl font-bold">Instala la migración de la fase 2</h1><p className="mt-2 text-zinc-300">No se pudo consultar el historial ni la revisión de candidatos.</p></main>;
 return <EnviosMarketing estado={estado.data as EstadoCampanas} candidatos={(candidatos.data||[]) as Candidato[]} borradores={(borradores.data||[]) as OpcionBorrador[]} habilitado={!!(cfg.config&&cfg.secreto&&cfg.limite&&cfg.habilitado)} limite={cfg.limite} secreto={!!cfg.secreto}/>;
}
