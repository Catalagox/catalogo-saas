export type PeriodoPlus = "mensual" | "anual";

export function accesoLinkes(registro = true, periodo?: PeriodoPlus) {
  const ruta = periodo ? "/suscripcion/perfil-plus" : "/dashboard";
  const destino = ruta + "?plantillas=paginas&origen=linkes" +
    (periodo ? "&periodo=" + periodo + "#plus-" + periodo : "");
  return "/auth?" + (registro ? "modo=registro&" : "") + "redirect=" + encodeURIComponent(destino);
}

export function marcaPanel(tipo: string, origen: unknown, dominio: unknown) {
  if (tipo !== "pagina_web") return false;
  // Una página sin dominio explícito usa linkes.bio por defecto en urlPublica.
  if (dominio === "linkes.bio" || dominio == null || dominio === "") return true;
  return origen === "linkes";
}

export function inicioLinkes() {
  if (typeof window !== "undefined" && process.env.NODE_ENV === "development" &&
      ["localhost", "127.0.0.1", "linkes.localhost"].includes(window.location.hostname)) {
    const url = new URL(window.location.origin);
    url.hostname = "linkes.localhost";
    return url.origin;
  }
  return "https://linkes.bio";
}
