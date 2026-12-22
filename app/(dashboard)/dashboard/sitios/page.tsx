import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, CheckCircle2, Globe2, LayoutTemplate, Pencil, QrCode, Store, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { urlPublica } from "@/lib/sitios/direccion-publica";

const card = "min-w-0 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 sm:p-7";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-card)] px-4 py-3 text-sm font-semibold hover:bg-[var(--bg-card-hover)]";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1ed760] px-4 py-3 text-sm font-bold text-[#092713] hover:bg-[#36e47a]";

export default async function MisSitiosPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth?redirect=%2Fdashboard%2Fsitios");
  const { data: sitio, error } = await supabase.from("catalogos")
    .select("id,nombre,slug,tipo_sitio,formato_enlace_publico,dominio_enlace_publico,subscription_status,pago_inicial_pendiente")
    .eq("user_id",user.id).maybeSingle();
  if (error) throw new Error("No pudimos cargar tu sitio.");
  if (!sitio) redirect("/onboarding");
  const esTienda = sitio.tipo_sitio === "tienda";
  const direccion = sitio.slug ? urlPublica(sitio.slug,!esTienda,sitio.formato_enlace_publico,sitio.dominio_enlace_publico) : null;
  const [publicacion, plan] = esTienda ? [{data:null,error:null},{data:null,error:null}] :
    await Promise.all([
      sitio.slug ? supabase.rpc("obtener_bloques_publicados",{p_slug:sitio.slug}).maybeSingle() : Promise.resolve({data:null,error:null}),
      supabase.from("perfil_plus_acceso").select("vence_el,cortesia_hasta").eq("catalogo_id",sitio.id).maybeSingle(),
    ]);
  const visible = Boolean(direccion && (esTienda ? !sitio.pago_inicial_pendiente : !publicacion.error && publicacion.data));
  const plus = Boolean(!plan.error && plan.data?.vence_el && Date.parse(plan.data.vence_el)>Date.now());
  const cortesia = Boolean(plus && plan.data?.cortesia_hasta && Date.parse(plan.data.cortesia_hasta)>Date.now());
  const nombrePlan = esTienda ? "Plan tienda" : plan.error ? "Plan no disponible" : plus ? cortesia ? "Perfil Plus · cortesía vigente" : "Perfil Plus" : "Perfil gratuito";
  const Icon = esTienda ? Store : UserRound;
  const Otro = esTienda ? UserRound : Store;
  return (
    <div className="mx-auto w-full max-w-6xl min-w-0 space-y-6 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0"><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Mis sitios</h1><p className="mt-2 text-sm text-[var(--text-secondary)]">Gestiona tu sitio y explora nuevos diseños para tu negocio o marca personal.</p></div>
        <Link href="/dashboard/plantillas" className={secondary}><LayoutTemplate size={18}/> Explorar plantillas</Link>
      </header>
      <div className="grid gap-4 xl:grid-cols-2">
        <article className={card}>
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-[var(--dashboard-logo-color)]"><Icon size={24}/></span>
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">{esTienda?"Tienda online":"Página de perfil"}</p><h2 className="break-words text-xl font-bold">{sitio.nombre || sitio.slug}</h2></div>
          </div>
          <div className="my-5 rounded-xl border border-[var(--border-card)] bg-[var(--bg-main)] p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-[var(--dashboard-logo-color)]"><CheckCircle2 size={16}/> Sitio actual</p>
            <p className="mt-2 break-all text-sm">{direccion || "Sin dirección pública"}</p>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">{nombrePlan} · {publicacion.error ? "Estado de publicación no disponible" : visible?"Publicado":"Sin publicar"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link className={primary} href={esTienda?"/dashboard/tienda-online/editor":"/dashboard/editor"}><Pencil size={16}/> Editar sitio</Link>
            <Link className={secondary} href="/dashboard/qr"><QrCode size={16}/> Enlace y QR</Link>
            {visible && direccion && <a className={secondary} href={direccion} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={16}/> Ver sitio</a>}
          </div>
        </article>
        <article className={card}>
          <div className="flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[var(--border-card)] text-[var(--dashboard-logo-color)]"><Otro size={24}/></span><div><h2 className="text-xl font-bold">{esTienda?"Página de perfil":"Tienda online"}</h2><p className="text-xs text-[var(--text-secondary)]">Explorar diseños</p></div></div>
          <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)]">{esTienda?"Reúne tus enlaces, redes sociales y contactos en una página personal.":"Muestra tus productos, organiza categorías y recibe pedidos desde tu catálogo digital."}</p>
          <div className="my-5 rounded-xl border border-[var(--border-card)] p-4 text-sm"><p className="font-semibold">Creación de un segundo sitio</p><p className="mt-1 text-[var(--text-secondary)]">Aún no está disponible. Puedes ver las plantillas sin modificar ni perder tu sitio actual.</p></div>
          <Link href={esTienda?"/dashboard/plantillas?tipo=paginas":"/dashboard/plantillas?tipo=tiendas"} className={secondary}><LayoutTemplate size={17}/> Ver plantillas de {esTienda?"perfil":"tienda"}</Link>
        </article>
      </div>
      <section className={card}><h2 className="flex items-center gap-2 text-lg font-bold"><Globe2 size={20} className="text-[var(--dashboard-logo-color)]"/> Administra tu presencia digital</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            {label:"Personaliza el diseño",desc:"Elige una plantilla y edítala antes de publicar.",href:"/dashboard/plantillas"},
            {label:"Comparte tu dirección",desc:"Personaliza el enlace y descarga tu código QR.",href:"/dashboard/qr"},
            {label:"Consulta tu plan",desc:"Revisa las opciones de suscripción disponibles.",href:esTienda?"/suscripcion":"/suscripcion/perfil-plus"}
          ].map(item=><Link key={item.href} href={item.href} className="rounded-xl border border-[var(--border-card)] p-4 hover:bg-[var(--bg-card-hover)]"><div className="flex items-start justify-between gap-2 font-semibold">{item.label}<ArrowUpRight size={17} className="shrink-0"/></div><p className="mt-2 text-sm text-[var(--text-secondary)]">{item.desc}</p></Link>)}
        </div>
      </section>
    </div>
  );
}
