import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { paginas } from "@/lib/sitios/seo";

import { camposSeo, ficha, hostPublico, mapaDominios, principal } from "@/lib/sitios/seo-publico";

export const dynamic = "force-dynamic";

// Solo las publicaciones confirmadas alimentan el mapa de perfiles.
const perfilesPublicados = unstable_cache(async () => {
  const admin = createAdminClient();
  const urls: string[] = [];
  const campos = camposSeo;
  const dominios = await mapaDominios();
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
      const url = principal(sitio, dominios);
      if (url) urls.push(url);
    }
    desde += publicaciones.data.length;
    if (publicaciones.data.length < 100) break;
  }

  return urls;
}, ["perfiles-publicados-v1"], { revalidate: 300, tags: ["seo-perfiles-publicados"] });

// Una sola lista compartida, independiente de cookies y del host de la solicitud.
// Se almacena únicamente la dirección pública, nunca datos de las cuentas.
const tiendasPublicas = unstable_cache(async () => {
  const publico = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const urls: string[] = [];
  const campos = camposSeo;
  const dominios = await mapaDominios();
  for (let desde = 0; ; ) {
    const { data, error } = await publico.from("catalogos")
      .select(`${campos}`)
      .or("tipo_sitio.eq.tienda,tipo_sitio.is.null").order("id").range(desde, desde + 99);
    if (error) throw error;
    if (!data.length) break;
    const tiendas = new Map<string, string>();
    for (const sitio of data) {
      const url = principal(sitio, dominios);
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
      tiendas.set(sitio.id, url);
    }
    // Se respeta la visibilidad anónima y se consulta por lotes de tiendas.
    for (let i = 0; tiendas.size; i += 200) {
      const productos = await publico.from("productos").select("catalogo_id,slug")
        .in("catalogo_id", [...tiendas.keys()]).eq("disponible", true)
        .order("id").range(i, i + 199);
      if (productos.error) throw productos.error;
      for (const producto of productos.data) {
        const base = tiendas.get(producto.catalogo_id);
        const url = base && ficha(base, producto.slug);
        if (url) urls.push(url);
      }
      if (productos.data.length < 200) break;
    }
    desde += data.length;
    if (data.length < 100) break;
  }
  return urls;
}, ["sitios-seo-v6"], { revalidate: 300 });

export async function GET(request: Request) {
  const host = await hostPublico(request.headers.get("host")).catch(() => null);
  if (!host) return new Response(null, { status: 404 });
  const urls = new Set(host === "linkes.bio" ? paginas.map(p => "https://linkes.bio" + p) : []);
  try {
    const [perfiles, tiendas] = await Promise.all([perfilesPublicados(), tiendasPublicas()]);
    // La propiedad de dominio verificada en Search Console cubre *.linkes.bio.
    // Cada subdominio sigue sirviendo su propio sitemap individual.
    for (const url of perfiles) {
      const destino = new URL(url);
      if (destino.hostname === host ||
          (host === "linkes.bio" && destino.hostname.endsWith(".linkes.bio"))) {
        urls.add(destino.href);
      }
    }
    for (const url of tiendas) {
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
