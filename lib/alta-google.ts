// Una marca temporal por intento, sin correo ni identificador de usuario.
export const inicioGoogle = "__Host-linkes-ga-inicio";
export const altaGoogle = "__Host-linkes-ga-alta";
export const ventana = 600;
export const opcionesMarca = { secure: true, sameSite: "lax", path: "/" } as const;

export function esAltaGoogle(inicio: string | undefined, usuario: {
  created_at: string;
  app_metadata: { provider?: string };
}, ahora: number) {
  const desde = Number(inicio);
  const alta = Date.parse(usuario.created_at);
  return usuario.app_metadata.provider === "google" &&
    Number.isSafeInteger(desde) && desde > 0 && desde <= ahora &&
    ahora - desde <= ventana * 1000 && alta >= desde && alta <= ahora;
}
