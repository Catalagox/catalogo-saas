export const DOMINIO_LINKES = "linkes.bio";
export const DOMINIO_CATALAGOX = "catalagox.com";

export function esHostLinkes(host: string | null | undefined) {
  const nombre = host?.toLowerCase().split(":")[0];

  return (
    nombre === DOMINIO_LINKES ||
    (process.env.NODE_ENV === "development" && nombre === "linkes.localhost")
  );
}

export function normalizarDireccion(valor: string) {
  return valor.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export const inicioRegistro = (categoria: "paginas" | "tiendas") =>
  `/auth?modo=registro&redirect=${encodeURIComponent(`/dashboard?plantillas=${categoria}`)}`;

export const DOMINIOS_PUBLICOS = [DOMINIO_LINKES, DOMINIO_CATALAGOX] as const;
export type DominioPublico = (typeof DOMINIOS_PUBLICOS)[number];

export function dominioPublico(esPagina: boolean, preferido?: string | null) {
  if (preferido === DOMINIO_LINKES || preferido === DOMINIO_CATALAGOX) return preferido;
  return esPagina ? DOMINIO_LINKES : DOMINIO_CATALAGOX;
}

export function urlPublica(slug: string, esPagina: boolean, formato?: string | null, preferido?: string | null) {
  const dominio = dominioPublico(esPagina, preferido);
  return formato === "subdominio" && esSlugSubdominio(slug)
    ? `https://${slug}.${dominio}`
    : `https://${dominio}/${encodeURIComponent(slug)}`;
}

// Las tiendas ya contabilizan visitas con el parámetro qr. Los enlaces copiados
// siguen limpios; solo los códigos QR comerciales incluyen esta marca.
export function urlCodigoQR(direccion: string, esPagina: boolean) {
  if (esPagina || !direccion) return direccion;
  const destino = new URL(direccion);
  destino.searchParams.set("qr", "1");
  return destino.toString();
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
