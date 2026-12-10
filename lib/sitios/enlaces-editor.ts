import { countriesRegistry, isCountryCode } from "../countries";

const redes = new Map([
  ["instagram", "instagram.com/"],
  ["facebook", "facebook.com/"],
  ["tiktok", "tiktok.com/@"],
  ["youtube", "youtube.com/@"],
  ["linkedin", "linkedin.com/in/"],
]);

export function prefijoWhatsApp(pais: string | null) {
  const codigo = pais?.trim().toUpperCase();
  if (!codigo || !isCountryCode(codigo)) return "";
  return codigo === "AR" ? "549" : countriesRegistry[codigo].phoneCode;
}

export function prefijoRed(icono: string) {
  return redes.get(icono);
}

function leerURL(valor: string) {
  const corregido = valor.replace(/^https?:\/{0,2}(?=[^/])/i, "https://");
  const direccion = corregido.startsWith("//") ? `https:${corregido}`
    : /^[\w-]+(?:\.[\w-]+)+\//.test(corregido) ? `https://${corregido}` : corregido;
  if (!URL.canParse(direccion)) return null;
  const url = new URL(direccion);
  return url.protocol === "https:" && !url.username && !url.password ? url : null;
}

function numeroWhatsApp(url: URL) {
  const host = url.hostname.replace(/^www\./, "");
  if (host === "wa.me") return url.pathname.match(/^\/(\d+)\/?$/)?.[1];
  if (["api.whatsapp.com", "web.whatsapp.com"].includes(host) && url.pathname === "/send") {
    const telefono = url.searchParams.get("phone");
    return telefono && /^\d+$/.test(telefono) ? telefono : undefined;
  }
}

export function mostrarEnlace(valor: string, icono: string, codigo: string) {
  const url = leerURL(valor);
  if (!url) return valor;
  if (icono === "whatsapp") {
    const numero = numeroWhatsApp(url);
    if (!numero) return valor;
    return codigo && numero.startsWith(codigo) ? numero.slice(codigo.length) : `+${numero}`;
  }
  const prefijo = prefijoRed(icono);
  const destino = url.hostname.replace(/^www\./, "") + url.pathname;
  if (prefijo && destino.startsWith(prefijo)) {
    const usuario = destino.slice(prefijo.length).replace(/\/$/, "");
    if (/^[\w.-]+$/.test(usuario) && !(icono === "facebook" && usuario.includes(".php"))) return usuario;
  }
  return valor;
}

export function completarEnlace(entrada: string, icono: string, codigo: string, anterior = "") {
  const valor = entrada.trim();
  if (!valor) return "";
  const url = leerURL(valor);
  if (url) {
    const numero = icono === "whatsapp" ? numeroWhatsApp(url) : undefined;
    if (!numero) return url.href;
    const destino = new URL(`https://wa.me/${numero}`);
    if (url.searchParams.has("text")) destino.searchParams.set("text", url.searchParams.get("text") ?? "");
    return destino.href;
  }

  if (icono === "whatsapp" && /^\+?[\d().\s-]+$/.test(valor)) {
    const digitos = valor.replace(/\D/g, "");
    if (!digitos) return valor;
    const internacional = valor.startsWith("+") || digitos.startsWith("00");
    const sinCero = digitos.replace(/^0+/, "");
    // Los móviles argentinos pueden escribirse localmente con 15 después del código de área.
    const local = codigo === "549" && sinCero.length === 12
      ? sinCero.replace(/^(\d{2,4})15(?=\d{6,8}$)/, "$1") : sinCero;
    const numero = internacional ? digitos.replace(/^00/, "")
      : !codigo || (digitos.startsWith(codigo) && digitos.length >= codigo.length + 10)
        ? digitos : codigo + local;
    if (!/^[1-9]\d{6,14}$/.test(numero) ||
      (!internacional && codigo === "549" && numero.length !== 13)) return valor;
    const destino = new URL(`https://wa.me/${numero}`);
    const mensaje = leerURL(anterior)?.searchParams.get("text");
    if (mensaje !== null && mensaje !== undefined) destino.searchParams.set("text", mensaje);
    return destino.href;
  }

  const prefijo = prefijoRed(icono);
  const usuario = valor.replace(/^@/, "");
  if (prefijo && /^[\w.-]+$/.test(usuario)) return `https://${prefijo}${usuario}`;
  return valor;
}
