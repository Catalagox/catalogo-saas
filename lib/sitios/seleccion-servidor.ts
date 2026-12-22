import "server-only";
import { cookies } from "next/headers";
import { COOKIE_SITIO, tipoSitio } from "./seleccion";
export async function tipoActivoServidor() {
  return tipoSitio((await cookies()).get(COOKIE_SITIO)?.value);
}
