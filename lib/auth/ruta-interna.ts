export function rutaInterna(valor: unknown): string {
  if (typeof valor !== "string" || !valor.startsWith("/") || valor.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(valor)) {
    return "/dashboard";
  }

  const origen = "https://www.catalagox.com";
  const destino = new URL(valor, origen);
  if (destino.origin !== origen || destino.pathname.startsWith("//")) return "/dashboard";

  return destino.pathname + destino.search + destino.hash;
}
