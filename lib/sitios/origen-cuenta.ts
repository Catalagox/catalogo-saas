import { headers } from "next/headers";
import { DOMINIO_CATALAGOX, esHostLinkes } from "./direccion-publica";

// Las cuentas y el checkout usan una única sesión en Catalagox.
export async function origenCuenta() {
  const host = (await headers()).get("host")?.toLowerCase();
  if (!host || !esHostLinkes(host)) return "";
  const local = /^linkes\.localhost(:\d{1,5})?$/.exec(host);
  if (process.env.NODE_ENV === "development" && local) {
    return "http://localhost" + (local[1] ?? "");
  }
  return "https://www." + DOMINIO_CATALAGOX;
}
