import {
  claveAnterior, claveSincronizacion, cookieConsentimiento, decisionCookie,
  duracionConsentimiento, permisoMedicion, estadosConsentimiento,
} from "./consentimiento";
import { altaGoogle } from "../alta-google";

export const idGoogle = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "G-181DBYJ8QZ";
export const checkoutPendiente = "linkes-ga-checkout-v1";

let consentimientoInicializado = false;
let consentimientoEnviado: boolean | null = null;
let bloqueoLocal = false;
const claveBloqueo = "linkes-ga-bloqueo-v2";

function bloqueado() {
  try { return bloqueoLocal || sessionStorage.getItem(claveBloqueo) === "1"; }
  catch { return bloqueoLocal; }
}
function marcarBloqueo(valor: boolean) {
  bloqueoLocal = valor;
  try {
    if (valor) sessionStorage.setItem(claveBloqueo, "1");
    else sessionStorage.removeItem(claveBloqueo);
  } catch {}
}
export function falloPersistencia() { return bloqueado(); }

export function tag(..._args: unknown[]) {
  const w = window as Window & {dataLayer?: unknown[]};
  (w.dataLayer ||= []).push(arguments);
}

export function prepararConsentimiento() {
  if (consentimientoInicializado) return;
  consentimientoInicializado = true;
  // Debe preceder a js/config/event, incluso si la aceptación ya está guardada.
  tag("consent", "default", estadosConsentimiento(false));
  tag("set", "ads_data_redaction", true);
  tag("set", "allow_google_signals", false);
  tag("set", "allow_ad_personalization_signals", false);
}

export function actualizarConsentimiento(acepta: boolean) {
  prepararConsentimiento();
  Object.assign(window, {["ga-disable-" + idGoogle]: !acepta});
  if (consentimientoEnviado === acepta) return;
  consentimientoEnviado = acepta;
  tag("consent", "update", estadosConsentimiento(acepta));
}

export function leerDecision(): string | null {
  try {
    if (bloqueado()) return "no";
    return decisionCookie(document.cookie);
  } catch { return null; }
}

export function permisoActual(): string | null {
  try { return bloqueado() ? null : permisoMedicion(document.cookie); }
  catch { return null; }
}

function escribirDecision(valor: string) {
  document.cookie = cookieConsentimiento + "=" + valor +
    "; Max-Age=" + duracionConsentimiento + "; Path=/; Secure; SameSite=Lax";
  return decisionCookie(document.cookie) === valor;
}

export function migrarPreferenciaAnterior() {
  // Un rechazo previo sigue siendo rechazo. Un sí anterior solo cubría Analytics:
  // no se reutiliza para activar la medición publicitaria de Google Ads.
  try {
    if (leerDecision() === null && localStorage.getItem(claveAnterior) === "no") {
      marcarBloqueo(!escribirDecision("no"));
      if (!bloqueado()) localStorage.removeItem(claveAnterior);
    }
  } catch { /* almacenamiento no disponible: mantener denegado por defecto */ }
}

export function guardarDecision(acepta: boolean): boolean {
  try {
    // Conservar el permiso vigente si el usuario confirma la misma selección.
    const anterior = leerDecision();
    const valor = acepta
      ? (anterior?.startsWith("si.") ? anterior : "si." + crypto.randomUUID().replace(/-/g, ""))
      : "no";
    if (!escribirDecision(valor)) {
      marcarBloqueo(true);
      return false;
    }
    marcarBloqueo(false);
    try {
      localStorage.removeItem(claveAnterior);
      localStorage.setItem(claveSincronizacion, crypto.randomUUID());
    } catch { /* la cookie sigue siendo válida */ }
    return true;
  } catch {
    marcarBloqueo(true);
    return false;
  }
}

export function limpiarMedicion() {
  try { sessionStorage.removeItem(checkoutPendiente); } catch {}
  try {
    document.cookie = altaGoogle + "=; Max-Age=0; Secure; SameSite=Lax; Path=/";
    for (const item of document.cookie.split(";")) {
      const nombre = item.trim().split("=")[0];
      if (!/^_(?:ga(?:_[A-Za-z0-9_-]+)?|gid|gat(?:_[A-Za-z0-9_-]+)?|gcl_[A-Za-z0-9_-]+|gac_[A-Za-z0-9_-]+)$/.test(nombre)) continue;
      for (const dominio of ["", "; Domain=linkes.bio"]) {
        document.cookie = nombre + "=; Max-Age=0; Path=/; Secure; SameSite=Lax" + dominio;
      }
    }
  } catch { /* no interferir con el servicio */ }
}
