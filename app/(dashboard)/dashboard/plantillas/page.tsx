import { elegirSitio } from "@/lib/sitios/seleccion";
import { tipoActivoServidor } from "@/lib/sitios/seleccion-servidor";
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
  const {data:sitios,error}=await supabase.from("catalogos").select("tipo_sitio,pago_inicial_pendiente").eq("user_id",user.id);
  const sitio = elegirSitio(sitios, await tipoActivoServidor());
  if(error)throw new Error("No pudimos cargar las plantillas.");
  if(!sitio)redirect("/onboarding");
  const permiso = await supabase.rpc("linkes_multisitio_activo");
  const otroTipo = sitio.tipo_sitio==="tienda"?"pagina_web":"tienda";
  const otro = sitios?.find(s=>s.tipo_sitio===otroTipo);
  return <div className="mx-auto w-full max-w-6xl min-w-0 pb-12">
    <Link href="/dashboard/sitios" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)]"><ArrowLeft size={16}/> Mis sitios</Link>
    <GaleriaDashboard otroExiste={Boolean(otro)} otroPendiente={Boolean(otro?.pago_inicial_pendiente)} puedeCrear={!permiso.error && permiso.data===true} tipoSitio={sitio.tipo_sitio==="tienda"?"tienda":"pagina_web"} categoriaInicial={tipo==="paginas"||tipo==="tiendas"?tipo:"todas"}/>
  </div>;
}
