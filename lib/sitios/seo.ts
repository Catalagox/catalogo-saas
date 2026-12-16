import { DOMINIOS_PUBLICOS, esSlugSubdominio, rutasReservadas, urlPublica } from "./direccion-publica";

export const paginas = ["/", "/perfil", "/crear-pagina-web", "/contacto",
  "/sobre-nosotros", "/suscripcion", "/suscripcion/perfiles", "/privacidad", "/terminos"];

export function hostSeo(valor: string | null) {
  const host = valor?.trim().toLowerCase().split(":")[0].replace(/\.$/, "") ?? "";
  // www es un alias de la plataforma, nunca un slug de cliente.
  const base = DOMINIOS_PUBLICOS.find(d => host === "www." + d);
  if (base) return base;
  if (process.env.NODE_ENV === "development" && ["localhost", "linkes.localhost"].includes(host)) return "linkes.bio";
  return DOMINIOS_PUBLICOS.some(base => host === base ||
    (host.endsWith("." + base) && esSlugSubdominio(host.slice(0, -base.length - 1)))) ? host : null;
}

export function direccionSeo(sitio: {
  slug: string | null;
  tipo_sitio: string | null;
  formato_enlace_publico: string | null;
  dominio_enlace_publico: string | null;
}) {
  const slug = sitio.slug;
  if (!slug || !/^[a-z0-9_-]+$/.test(slug) || rutasReservadas.has(slug)) return null;
  const url = urlPublica(slug, sitio.tipo_sitio === "pagina_web",
    sitio.formato_enlace_publico, sitio.dominio_enlace_publico);
  return url === "https://linkes.bio/perfil" ? null : url;
}
