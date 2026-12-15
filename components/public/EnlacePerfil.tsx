import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { colorPerfil, enlaceHttps, type BloqueSitio } from "@/lib/sitios/bloques";
import { obtenerIconoPerfil } from "./iconosPerfil";

export default function EnlacePerfil({ bloque, vistaPrevia, editar, editarIcono, registrarClick, fondoPredeterminado, etiqueta }: {
  bloque: BloqueSitio;
  vistaPrevia: boolean;
  editar?: () => void;
  editarIcono?: () => void;
  registrarClick?: () => void;
  fondoPredeterminado?: string;
  etiqueta?: ReactNode;
}) {
  const href = enlaceHttps(bloque.url);
  const { Icono } = obtenerIconoPerfil(bloque.icono);
  const { forma, acabado, color, colorTexto, formaIcono, fondoIcono, colorIcono } = bloque.disenoEnlace ?? {};
  const bordeIcono = formaIcono === "cuadrado" ? "rounded-none" : formaIcono === "redondo" ? "rounded-full" : "rounded-lg";
  const claseIcono = `grid size-9 place-items-center ${bordeIcono}`;
  const estiloIcono = {
    color: colorPerfil(colorIcono),
    backgroundColor: colorPerfil(fondoIcono) ?? (formaIcono ? "rgb(255 255 255 / 0.14)" : undefined),
  };
  const borde = forma === "cuadrado" ? "rounded-none" : forma === "redondo" ? "rounded-full" : "rounded-2xl";
  const base = colorPerfil(color);
  const tono = base ?? fondoPredeterminado ?? "#167052";
  const estilo = {
    color: colorPerfil(colorTexto) ?? (fondoPredeterminado ? (acabado === "contorno" ? "#122923" : "#ffffff") : undefined),
    borderColor: base,
    backgroundColor: acabado === "solido" ? tono : acabado === "contorno" ? "transparent" : fondoPredeterminado ? tono : base ? `${base}38` : "rgb(255 255 255 / 0.10)",
    backgroundImage: acabado === "degradado" ? `linear-gradient(135deg, ${tono}, ${tono}55)` : undefined,
  };
  const clase = `relative grid min-h-14 w-full grid-cols-[auto_1fr_auto] items-center gap-3 border border-white/25 px-4 py-3 font-semibold ${borde}`;
  const contenido = <>
    <span className={claseIcono} style={estiloIcono}><Icono size={19} aria-hidden="true" /></span>
    <span className={fondoPredeterminado ? "min-w-0 text-center" : "min-w-0"}>{etiqueta ?? (bloque.texto || "Editar enlace")}</span>
    <ArrowUpRight size={17} aria-hidden="true" className={href ? "opacity-80" : "invisible"} />
  </>;
  if (editar && editarIcono) return (
    <div data-bloque-editor={bloque.id} className="relative">
      <button type="button" className={clase + " cursor-pointer hover:brightness-125 focus-visible:outline-2"} style={estilo} onClick={editar}>{contenido}</button>
      <button type="button" aria-label={`Cambiar icono de ${bloque.texto || "este enlace"}`}
        className={`absolute left-3 top-1/2 size-11 -translate-y-1/2 cursor-pointer hover:outline-1 focus-visible:outline-2 ${bordeIcono}`}
        onClick={editarIcono} />
    </div>
  );
  if (vistaPrevia || !href) return <div className={clase} style={estilo}>{contenido}</div>;
  return <a href={href} onClick={registrarClick} className={clase + " hover:brightness-125 focus-visible:outline-2"} style={estilo}>{contenido}</a>;
}
