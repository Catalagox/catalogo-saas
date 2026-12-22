"use client";
import type { ReactNode } from "react";
import { guardarTipoActivo, type TipoSitio } from "@/lib/sitios/seleccion";

// Navegación completa para que el panel, el servidor y las consultas carguen
// el mismo sitio; un cambio de preferencia nunca modifica los datos.
export default function SeleccionarSitio({tipo, href, className, children}: {
  tipo: TipoSitio; href: string; className: string; children: ReactNode;
}) {
  return <button type="button" className={className} onClick={()=>{
    guardarTipoActivo(tipo);
    window.location.assign(href);
  }}>{children}</button>;
}
