import { VERSION_CONSENTIMIENTO } from "./modelo";

// Sólo zonas privadas de entrada. No aparece en sitios públicos, editores,
// checkout, recuperación de contraseña, administración ni preferencias.
const RUTAS = new Set([
  "/dashboard", "/dashboard/sitios", "/dashboard/plantillas",
  "/onboarding", "/elegir-plantilla", "/panel-web",
]);
export function rutaParaPreferencias(pathname: string): boolean {
  return RUTAS.has(pathname.replace(/\/$/, "") || "/");
}
export function hostParaPreferencias(host: string): boolean {
  return host === "linkes.bio" || host === "localhost" || host === "127.0.0.1";
}
type Preferencia = { email: string; acepta: boolean; version_texto: string };
export function faltaDecision(preferencia: Preferencia | null, email: string): boolean {
  if (!preferencia || preferencia.email !== email.trim().toLowerCase()) return true;
  // Una negativa nunca se ignora por un cambio de versión del texto.
  if (!preferencia.acepta) return false;
  return preferencia.version_texto !== VERSION_CONSENTIMIENTO;
}
