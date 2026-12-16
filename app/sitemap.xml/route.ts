import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { direccionSeo, hostSeo, paginas } from "@/lib/sitios/seo";

export const dynamic = "force-dynamic";

// Una sola lista compartida, independiente de cookies y del host de la solicitud.
// Se almacena únicamente la dirección pública, nunca datos de las cuentas.
const direcciones = unstable_cache(async () => {
  const admin = createAdminClient();
  const publico = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const urls: string[] = [];
  const campos = "id,slug,tipo_sitio,formato_enlace_publico,dominio_enlace_publico" as const;
  // Se consultan las publicaciones por separado para no depender de una
  // relación embebida de PostgREST ni incluir los borradores.
  for (let desde = 0; ; ) {
    const publicaciones = await admin.from("sitio_publicaciones").select("catalogo_id")
      .order("catalogo_id").range(desde, desde + 99);
    if (publicaciones.error) throw publicaciones.error;
    if (!publicaciones.data.length) break;
    const perfiles = await admin.from("catalogos").select(campos)
      .eq("tipo_sitio", "pagina_web").in("id", publicaciones.data.map(p => p.catalogo_id));
    if (perfiles.error) throw perfiles.error;
    for (const sitio of perfiles.data) {
      const url = direccionSeo(sitio);
      if (url) urls.push(url);
    }
    desde += publicaciones.data.length;
    if (publicaciones.data.length < 100) break;
  }

  for (let desde = 0; ; ) {
    const { data, error } = await publico.from("catalogos")
      .select(`${campos},suscripcion_activa,subscription_status,plan_vence_el`)
      .or("tipo_sitio.eq.tienda,tipo_sitio.is.null").order("id").range(desde, desde + 99);
    if (error) throw error;
    if (!data.length) break;
    for (const sitio of data) {
      const url = direccionSeo(sitio);
      if (!url) continue;
      const activa = sitio.suscripcion_activa &&
        ["active", "trialing", "trial"].includes(sitio.subscription_status) &&
        Date.parse(sitio.plan_vence_el) >= Date.now();
      if (!activa) {
        const acceso = await publico.rpc("catalogo_con_acceso_gratis", { p_catalogo_id: sitio.id });
        if (acceso.error) throw acceso.error;
        if (acceso.data !== true) continue;
      }
      urls.push(url);
    }
    desde += data.length;
    if (data.length < 100) break;
  }
  return urls;
}, ["sitios-seo-v1"], { revalidate: 300 });

export async function GET(request: Request) {
  const host = hostSeo(request.headers.get("host"));
  if (!host) return new Response(null, { status: 404 });
  const urls = new Set(host === "linkes.bio" ? paginas.map(p => "https://linkes.bio" + p) : []);
  try {
    for (const url of await direcciones()) {
      if (new URL(url).hostname === host) urls.add(url);
    }
  } catch (error) {
    console.error("Error al consultar el sitemap", error);
    return new Response("Temporalmente no disponible", { status: 503, headers: { "Retry-After": "300" } });
  }
  if (!urls.size) return new Response(null, { status: 404 });
  const filas = Array.from(urls, url => `  <url><loc>${url.replaceAll("&", "&amp;")}</loc></url>`);
  return new Response(['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...filas, "</urlset>"].join("\n"),
    { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=60" } });
}
