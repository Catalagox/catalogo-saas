export const DOMINIO_LINKES = "linkes.bio";
export const DOMINIO_CATALAGOX = "catalagox.com";

export const inicioRegistro = (categoria: "paginas" | "tiendas") =>
  `/auth?modo=registro&redirect=${encodeURIComponent(`/dashboard?plantillas=${categoria}`)}`;

export function dominioPublico(esPagina: boolean) {
  return esPagina ? DOMINIO_LINKES : DOMINIO_CATALAGOX;
}

export function urlPublica(slug: string, esPagina: boolean, formato?: string | null) {
  const dominio = dominioPublico(esPagina);
  return formato === "subdominio" && esSlugSubdominio(slug)
    ? `https://${slug}.${dominio}`
    : `https://${dominio}/${encodeURIComponent(slug)}`;
}

export const rutasReservadas = new Set([
  "api", "auth", "categorias", "configuracion", "contacto", "crear-pagina-web",
  "dashboard", "demo-plantillas", "elegir-plantilla", "facturacion", "inicio-linkes",
  "onboarding", "panel-web", "plantilla-demo", "preview-catalogo", "preview-editor",
  "privacidad", "sobre-nosotros", "suscripcion", "terminos",
]);

const subdominiosReservados = new Set(["www", "mail", "smtp", "imap", "ftp", "ns1", "ns2", "autodiscover"]);

export function esSlugSubdominio(slug: string) {
  return slug.length <= 63 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    && !rutasReservadas.has(slug) && !subdominiosReservados.has(slug);
}
