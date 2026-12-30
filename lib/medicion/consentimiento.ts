// Única fuente de verdad para la medición de Google, también en el servidor.
// El identificador aleatorio vincula marcas temporales a una aceptación concreta;
// nunca se envía a Google ni identifica una cuenta.
export const cookieConsentimiento = "__Host-linkes-ga-consent-v2";
export const cookieSinGA = "__Host-linkes-sin-ga";
export const claveAnterior = "linkes-ga-consent-v1";
export const claveSincronizacion = "linkes-ga-consent-cambio-v2";
export const duracionConsentimiento = 180 * 24 * 60 * 60;

export function valorCookie(cookies: string, nombre: string): string | null {
  const valores = cookies.split(";").map(p => p.trim())
    .filter(p => p.startsWith(nombre + "="))
    .map(p => p.slice(nombre.length + 1));
  return valores.length === 1 ? valores[0] : null;
}

export function decisionCookie(cookies: string): string | null {
  const valor = valorCookie(cookies, cookieConsentimiento);
  return valor === "no" || (valor && /^si\.[a-f0-9]{32}$/.test(valor)) ? valor : null;
}

export function permisoMedicion(cookies: string): string | null {
  const decision = decisionCookie(cookies);
  return decision?.startsWith("si.") && valorCookie(cookies, cookieSinGA) !== "1" ? decision : null;
}

export function estadosConsentimiento(acepta: boolean) {
  const estado = acepta ? "granted" : "denied";
  return {
    analytics_storage: estado,
    ad_storage: estado,
    ad_user_data: estado,
    ad_personalization: "denied",
  } as const;
}

// El origen y la ruta están fijados por la aplicación. Nunca reenviar parámetros
// de autenticación, correos, slugs de clientes u otros datos de la URL.
const parametrosAtribucion = ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign"] as const;
export function urlMedicion(path: string, search = ""): string {
  const url = new URL("https://linkes.bio");
  url.pathname = path === "/inicio-linkes" ? "/perfil" : path;
  const params = new URLSearchParams(search);
  for (const nombre of parametrosAtribucion) {
    const valor = params.get(nombre);
    if (!valor) continue;
    const valido = nombre.startsWith("utm_") ? /^[\w.-]{1,80}$/.test(valor) : /^[A-Za-z0-9_-]{1,512}$/.test(valor);
    if (valido) url.searchParams.set(nombre, valor);
  }
  return url.toString();
}
