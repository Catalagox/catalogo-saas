import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import GaleriaDashboard from "@/components/dashboard/GaleriaDashboard";

export default async function PlantillasDashboard({searchParams}:{searchParams:Promise<{tipo?:string}>}) {
  const {tipo}= await searchParams;
  const supabase = await createClient();
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user)redirect("/auth?redirect=%2Fdashboard%2Fplantillas");
  const {data:sitio,error}=await supabase.from("catalogos").select("tipo_sitio").eq("user_id",user.id).maybeSingle();
  if(error)throw new Error("No pudimos cargar las plantillas.");
  if(!sitio)redirect("/onboarding");
  return <div className="mx-auto w-full max-w-6xl min-w-0 pb-12">
    <Link href="/dashboard/sitios" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)]"><ArrowLeft size={16}/> Mis sitios</Link>
    <GaleriaDashboard tipoSitio={sitio.tipo_sitio==="tienda"?"tienda":"pagina_web"} categoriaInicial={tipo==="paginas"||tipo==="tiendas"?tipo:"todas"}/>
  </div>;
}
