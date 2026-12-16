import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { direccionSeo, hostSeo } from "./seo";
import { DOMINIOS_PUBLICOS, rutasReservadas } from "./direccion-publica";

export const camposSeo = "id,slug,tipo_sitio,formato_enlace_publico,dominio_enlace_publico,suscripcion_activa,subscription_status,plan_vence_el" as const;

type Sitio = Parameters<typeof direccionSeo>[0] & {
  id: string;
  suscripcion_activa: boolean | null;
  subscription_status: string | null;
  plan_vence_el: string | null;
};

const propios = unstable_cache(async () => {
  const db = createAdminClient();
  const lista: [string, string][] = [];
  for (let i = 0; ; i += 100) {
    const { data, error } = await db.from("dominios").select("catalogo_id,dominio")
      .eq("estado", "activo").eq("verificado", true).eq("es_principal", true)
      .order("dominio").range(i, i + 99);
    if (error) throw error;
    for (const fila of data) {
      const host = fila.dominio?.toLowerCase();
      if (host && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)
          && !DOMINIOS_PUBLICOS.some(d => host === d || host.endsWith("." + d)))
        lista.push([fila.catalogo_id, host]);
    }
    if (data.length < 100) return lista;
  }
}, ["seo-dominios-principales-6"], { revalidate: 300 });

export async function hostPublico(valor: string | null) {
  const base = hostSeo(valor);
  if (base) return base;
  const host = valor?.toLowerCase().split(":")[0];
  return host && (await propios()).some(([, d]) => d === host) ? host : null;
}

export function principal(s: Sitio, dominios: Map<string, string>) {
  const propio = dominios.get(s.id);
  if (propio && s.suscripcion_activa && ["active", "trialing"].includes(s.subscription_status ?? "")
    && Date.parse(s.plan_vence_el ?? "") >= Date.now()) return "https://" + propio;
  return direccionSeo(s);
}

export async function mapaDominios() {
  try { return new Map(await propios()); }
  catch { console.error("No se pudieron consultar los dominios SEO"); return new Map<string,string>(); }
}

// Se invoca únicamente después de confirmar la publicación o el acceso a la tienda.
export const canonica = cache(async (slug: string) => {
  try {
    const { data, error } = await createAdminClient().from("catalogos").select(camposSeo)
      .eq("slug", slug).maybeSingle();
    if (!error && data) return principal(data, await mapaDominios());
  } catch { console.error("No se pudo resolver la URL principal"); }
  return null;
});

export function ficha(base: string, slug: string) {
  if (!slug || slug === "." || slug === ".." || /[\/\\?#\u0000-\u001f]/.test(slug)) return null;
  if (new URL(base).pathname === "/" && (rutasReservadas.has(slug) || /^(api|_next)$|\.(txt|xml|js|css|png|svg|jpe?g|webp|ico|avif|gif)$/i.test(slug))) return null;
  return base + "/" + encodeURIComponent(slug);
}
