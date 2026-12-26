export const VERSION_CONSENTIMIENTO = "2026-12-26-v1";
export const TEXTO_CONSENTIMIENTO = "Quiero recibir por correo electrónico novedades, nuevas plantillas y ofertas de Linkes.bio. Es opcional y puedo retirar mi permiso en cualquier momento sin afectar mi cuenta.";
export const PREFERENCIAS = "/dashboard/preferencias-correo";
export const REMITENTE = "Linkes.bio <novedades@marketing.linkes.bio>";
export const RESPONDER_A = "contacto@linkes.bio";
export type Segmento = "sin_sitio" | "sin_sitio_inactivos";
export type Contenido = {
  nombre: string; asunto: string; titular: string; mensaje: string;
  boton: string; segmento: Segmento;
};
export type Borrador = Contenido & { id: string; actualizado_el: string };
export type Resumen = {
  total: number; sin_sitio: number; candidatos: number; inactivos: number;
  permisos: number; candidatos_con_permiso: number; inactivos_con_permiso: number;
};
export type Prueba = {
  id: string; borrador_id: string; asunto: string; estado: "reservada" | "aceptada" | "rechazada" | "incierta";
  creado_el: string; resend_id: string | null;
};
export const INICIAL: Contenido = {
  nombre: "Reactivación de Catalagox",
  asunto: "Catalagox ahora es Linkes.bio: crea tu perfil gratis",
  titular: "Catalagox evoluciona. Ahora somos Linkes.bio.",
  mensaje: "Hace un tiempo te registraste en Catalagox. Hoy queremos invitarte a descubrir Linkes.bio, nuestra plataforma renovada.\n\nElige una plantilla, personaliza tu perfil y reúne tus redes sociales y enlaces en una sola página. Puedes empezar con el plan gratuito, sin necesidad de contratar una tienda.\n\nEntra con tu cuenta de siempre y descubre las nuevas posibilidades.",
  boton: "Crear mi perfil gratis",
  segmento: "sin_sitio_inactivos",
};
export const limites = { nombre:100, asunto:150, titular:120, mensaje:1800, boton:55 } as const;
export function validarContenido(value: unknown): Contenido | null {
  if (!value || typeof value !== "object") return null;
  const o = value as Record<string, unknown>;
  const result: Record<string,string> = {};
  for (const key of Object.keys(limites) as (keyof typeof limites)[]) {
    const v = o[key];
    if (typeof v !== "string" || !v.trim() || v.trim().length > limites[key] ||
        (key !== "mensaje" && /[\r\n\u0000-\u001f\u007f]/.test(v)) ||
        (key === "mensaje" && /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))) return null;
    result[key] = v.trim();
  }
  if (o.segmento !== "sin_sitio" && o.segmento !== "sin_sitio_inactivos") return null;
  return {...result, segmento:o.segmento} as Contenido;
}
export function esUuid(v: unknown): v is string {
  return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}
