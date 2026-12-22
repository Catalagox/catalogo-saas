import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, CheckCircle2, Globe2, LayoutTemplate, Pencil, QrCode, Store, UserRound, Plus, ArrowRight, CreditCard } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { urlPublica } from "@/lib/sitios/direccion-publica";
import { elegirSitio, type TipoSitio } from "@/lib/sitios/seleccion";
import { tipoActivoServidor } from "@/lib/sitios/seleccion-servidor";
import SeleccionarSitio from "@/components/dashboard/SeleccionarSitio";

const card = "flex min-w-0 flex-col rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 sm:p-7";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-card)] px-4 py-3 text-sm font-semibold hover:bg-[var(--bg-card-hover)]";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1ed760] px-4 py-3 text-sm font-bold text-[#092713] hover:bg-[#36e47a]";
const tipos: TipoSitio[] = ["pagina_web","tienda"];

export default async function MisSitiosPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth?redirect=%2Fdashboard%2Fsitios");
  const {data:sitios,error}=await supabase.from("catalogos")
    .select("id,nombre,slug,tipo_sitio,formato_enlace_publico,dominio_enlace_publico,subscription_status,pago_inicial_pendiente,suscripcion_activa,plan_tipo,plan_vence_el")
    .eq("user_id",user.id);
  if (error) throw new Error("No pudimos cargar tus sitios.");
  if (!sitios?.length) redirect("/onboarding");
  const actual = elegirSitio(sitios,await tipoActivoServidor());
  // El RPC se instala con la migración final. Una base sin migrar mantiene
  // deshabilitada la creación adicional (no intenta insertar un segundo sitio).
  const permiso = await supabase.rpc("linkes_multisitio_activo");
  const permiteCrear = !permiso.error && permiso.data === true;
  const ahora=Date.now();
  const modelos = await Promise.all(tipos.map(async tipo=>{
    const sitio = sitios.find(s=>s.tipo_sitio===tipo);
    if (!sitio) return {tipo,sitio:null,visible:false,activo:false,plan:"",direccion:null};
    const esTienda=tipo==="tienda";
    const direccion=sitio.slug?urlPublica(sitio.slug,!esTienda,sitio.formato_enlace_publico,sitio.dominio_enlace_publico):null;
    if(esTienda){
      const {data:gratis,error:eg}=await supabase.from("accesos_gratis").select("vence_el").eq("catalogo_id",sitio.id).maybeSingle();
      const cortesia=Boolean(!eg&&gratis?.vence_el&&Date.parse(gratis.vence_el)>ahora);
      const vigente=Boolean(sitio.plan_vence_el&&Date.parse(sitio.plan_vence_el)>ahora);
      const activo=!sitio.pago_inicial_pendiente&&(cortesia||(!["past_due","canceled"].includes(sitio.subscription_status)&&(vigente||["active","trialing"].includes(sitio.subscription_status))));
      const visible=Boolean(direccion&&!sitio.pago_inicial_pendiente&&(cortesia||(sitio.suscripcion_activa&&["active","trial","trialing"].includes(sitio.subscription_status)&&(!sitio.plan_vence_el||vigente))));
      const plan=cortesia?"Acceso de cortesía":sitio.plan_tipo==="basic"?"Tienda Basic":sitio.plan_tipo==="pro"?"Tienda Pro":"Plan tienda";
      return {tipo,sitio,direccion,activo,visible,plan};
    }
    const [publicacion,plus]=await Promise.all([
      sitio.slug?supabase.rpc("obtener_bloques_publicados",{p_slug:sitio.slug}).maybeSingle():Promise.resolve({data:null,error:null}),
      supabase.from("perfil_plus_acceso").select("vence_el,cortesia_hasta").eq("catalogo_id",sitio.id).maybeSingle(),
    ]);
    const premium=Boolean(!plus.error&&plus.data?.vence_el&&Date.parse(plus.data.vence_el)>ahora);
    const cortesia=Boolean(premium&&plus.data?.cortesia_hasta&&Date.parse(plus.data.cortesia_hasta)>ahora);
    return {tipo,sitio,direccion,activo:true,visible:Boolean(direccion&&!publicacion.error&&publicacion.data),plan:plus.error?"Plan no disponible":premium?cortesia?"Perfil Plus · cortesía":"Perfil Plus":"Perfil gratuito"};
  }));
  return <div className="mx-auto w-full max-w-6xl min-w-0 space-y-6 pb-12">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Mis sitios</h1><p className="mt-2 text-sm text-[var(--text-secondary)]">Administra tu perfil y tu tienda desde una misma cuenta.</p></div>
      <Link href="/dashboard/plantillas" className={secondary}><LayoutTemplate size={18}/> Explorar plantillas</Link>
    </header>
    <div className="grid gap-4 xl:grid-cols-2">
      {modelos.map(({tipo,sitio,plan,visible,activo,direccion})=>{
        const esTienda=tipo==="tienda";
        const Icon=esTienda?Store:UserRound;
        const nombre=esTienda?"Tienda online":"Página de perfil";
        return <article key={tipo} className={card}>
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-[var(--dashboard-logo-color)]"><Icon size={24}/></span>
            <div className="min-w-0"><p className="text-xs font-semibold text-[var(--text-secondary)]">{nombre}</p><h2 className="break-words text-xl font-bold">{sitio?.nombre||"Aún no creado"}</h2></div>
            {sitio?.id===actual?.id&&<span className="ml-auto shrink-0 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-[var(--dashboard-logo-color)]">Seleccionado</span>}
          </div>
          {sitio?<><div className="my-5 rounded-xl border border-[var(--border-card)] bg-[var(--bg-main)] p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">{visible?<CheckCircle2 size={17} className="text-[var(--dashboard-logo-color)]"/>:<Globe2 size={17}/>} {visible?"Publicado":sitio.pago_inicial_pendiente?"Pago pendiente":activo?"Sin publicar":"Plan inactivo"}</p>
            <p className="mt-2 break-all text-sm">{direccion||"Sin dirección pública"}</p>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">{plan}</p>
          </div>
          <div className="mt-auto flex flex-wrap gap-2">
            {activo?<><SeleccionarSitio tipo={tipo} href="/dashboard" className={primary}>Abrir panel <ArrowRight size={16}/></SeleccionarSitio>
              <SeleccionarSitio tipo={tipo} href={esTienda?"/dashboard/tienda-online/editor":"/dashboard/editor"} className={secondary}><Pencil size={16}/> Editar</SeleccionarSitio>
              <SeleccionarSitio tipo={tipo} href="/dashboard/qr" className={secondary}><QrCode size={16}/> QR</SeleccionarSitio></>:<SeleccionarSitio tipo={tipo} href="/suscripcion" className={primary}><CreditCard size={16}/>{sitio.pago_inicial_pendiente?"Completar pago":"Reactivar plan"}</SeleccionarSitio>}
            {visible&&direccion&&<a className={secondary} href={direccion} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={16}/> Ver sitio</a>}
          </div></>:<>
            <p className="my-5 text-sm leading-relaxed text-[var(--text-secondary)]">{esTienda?"Crea tu catálogo, organiza productos y recibe pedidos sin modificar tu perfil.":"Reúne tu información, enlaces y redes sociales sin modificar tu tienda."}</p>
            <div className="mt-auto flex flex-wrap gap-2">
              {permiteCrear?<Link className={primary} href={"/onboarding?nuevo="+tipo}><Plus size={17}/>Crear {esTienda?"tienda":"perfil"}</Link>:<Link className={secondary} href={"/dashboard/plantillas?tipo="+(esTienda?"tiendas":"paginas")}><LayoutTemplate size={17}/> Ver plantillas</Link>}
            </div>
            {!permiteCrear&&<p className="mt-3 text-xs text-[var(--text-secondary)]">La creación adicional se habilitará después de completar la actualización del sistema.</p>}
          </>}
        </article>;
      })}
    </div>
  </div>;
}
