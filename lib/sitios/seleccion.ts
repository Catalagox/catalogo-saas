// La preferencia es solo navegación. Cada consulta sigue filtrando por auth.uid().
export const COOKIE_SITIO = "linkes_sitio_activo";
export type TipoSitio = "pagina_web" | "tienda";
export type SitioSeleccionable = { tipo_sitio: string; pago_inicial_pendiente?: boolean | null };

export function tipoSitio(valor: unknown): TipoSitio | null {
  return valor === "tienda" || valor === "pagina_web" ? valor : null;
}

export function elegirSitio<T extends SitioSeleccionable>(
  sitios: readonly T[] | null | undefined, preferido: unknown,
): T | null {
  const lista = (sitios ?? []).filter(s => tipoSitio(s.tipo_sitio));
  const tipo = tipoSitio(preferido);
  return (tipo && lista.find(s => s.tipo_sitio === tipo)) ||
    lista.find(s => s.tipo_sitio === "pagina_web" && !s.pago_inicial_pendiente) ||
    lista.find(s => !s.pago_inicial_pendiente) || lista[0] || null;
}

export function tipoDeRuta(path: string): TipoSitio | null {
  if (path === "/dashboard/editor" || path === "/dashboard/perfil-plus") return "pagina_web";
  const tienda = ["/dashboard/tienda-online","/dashboard/agregar-producto","/dashboard/productos",
    "/dashboard/categorias","/dashboard/pedidos","/dashboard/paginas","/dashboard/ajustes/dominios"];
  return tienda.some(r => path === r || path.startsWith(r+"/")) ? "tienda" : null;
}
export function leerTipoActivo(): TipoSitio | null {
  if (typeof document === "undefined") return null;
  const cookie = document.cookie.split("; ").find(item => item.startsWith(COOKIE_SITIO + "="));
  return tipoSitio(cookie?.slice(COOKIE_SITIO.length+1));
}
export function guardarTipoActivo(tipo: TipoSitio) {
  if (typeof document === "undefined") return;
  document.cookie = COOKIE_SITIO+"="+tipo+"; Path=/; Max-Age=31536000; SameSite=Lax"+
    (location.protocol === "https:" ? "; Secure" : "");
}
