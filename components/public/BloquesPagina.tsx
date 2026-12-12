"use client";

import { Badge, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { colorPerfil, enlaceHttps, esBienvenidaServicios, esPerfilEnlaces, leerDisenoPerfil, obtenerFotoPerfil, type BloqueSitio, type SeleccionPerfil } from "@/lib/sitios/bloques";
import FondoPlus from "./FondoPlus";
import BienvenidaServicios from "./BienvenidaServicios";
import EnlacePerfil from "./EnlacePerfil";

function FotoPerfil({ url, iniciales }: { url?: string; iniciales?: string }) {
  const [fallo, setFallo] = useState(false);
  return (
    <span className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border border-white/35 bg-white/10 text-2xl font-bold">
      <span aria-hidden="true">{iniciales}</span>
      {url && !fallo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="absolute inset-0 size-full object-cover" referrerPolicy="no-referrer" onError={() => setFallo(true)} />
      )}
    </span>
  );
}

function registrarEvento(slug: string, enlace?: string) {
  void fetch("/api/perfil-plus/evento", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slug, enlace }),
    keepalive: true,
  }).catch(() => {});
}

export default function BloquesPagina({
  bloques,
  vistaPrevia = false,
  perfil = esPerfilEnlaces(bloques),
  diseno = leerDisenoPerfil(bloques),
  onEditar,
  onAgregarServicio,
  onEditarNombre,
  plusActivo = false,
  slugEstadisticas,
}: {
  bloques: BloqueSitio[];
  vistaPrevia?: boolean;
  perfil?: boolean;
  diseno?: ReturnType<typeof leerDisenoPerfil>;
  plusActivo?: boolean;
  slugEstadisticas?: string;
  onAgregarServicio?: () => void;
  onEditarNombre?: () => void;
  onEditar?: (seleccion: SeleccionPerfil) => void;
}) {
  const visitaRegistrada = useRef<string | null>(null);
  const slugMedido = plusActivo && !vistaPrevia ? slugEstadisticas : undefined;
  useEffect(() => {
    if (!slugMedido || visitaRegistrada.current === slugMedido) return;
    visitaRegistrada.current = slugMedido;
    registrarEvento(slugMedido);
  }, [slugMedido]);

  if (esBienvenidaServicios(bloques)) {
    return <BienvenidaServicios plusActivo={plusActivo} bloques={bloques} diseno={diseno} vistaPrevia={vistaPrevia} onEditar={onEditar} onAgregarServicio={onAgregarServicio} onEditarNombre={onEditarNombre} />;
  }

  if (perfil) {
    const titulo = bloques.find((bloque) => bloque.tipo === "titulo" && bloque.texto.trim());
    const iniciales = titulo?.texto.trim().split(/\s+/).slice(0, 2)
      .map((palabra) => Array.from(palabra)[0]).join("").toUpperCase();

    const editable = "cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 hover:outline-1 hover:outline-offset-4";
    const efecto = plusActivo ? diseno.animacion : undefined;
    const colorTarjeta = diseno.fondoMain?.toLowerCase() === diseno.fondo?.toLowerCase()
      ? undefined : diseno.fondoMain;
    const fotoUrl = obtenerFotoPerfil(diseno);
    const foto = (
      <span className="relative inline-flex shrink-0">
        <FotoPerfil key={fotoUrl ?? ""} url={fotoUrl} iniciales={iniciales} />
        {plusActivo && (
          <span role="img" aria-label="Perfil Plus" title="Perfil Plus"
            className="pointer-events-none absolute -right-1 bottom-0 grid size-9 place-items-center drop-shadow-md">
            <Badge size={36} fill="#1685f8" stroke="#ffffff" strokeWidth={1.3} aria-hidden="true" />
            <Check size={18} stroke="#ffffff" strokeWidth={3.6} className="absolute" aria-hidden="true" />
          </span>
        )}
      </span>
    );

    return (
      <div
        className={`relative isolate min-h-[inherit] flex-1 px-4 py-8 text-center text-white sm:px-7 sm:py-12 ${diseno.fondo ? "" : "bg-gradient-to-b from-emerald-950 via-emerald-900 to-slate-950"}`}
        style={{ backgroundColor: diseno.fondo, color: diseno.texto }}
      >
        {efecto && <FondoPlus efecto={efecto} />}
        {onEditar && (
          <button type="button" aria-label="Editar fondo exterior" className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px]" onClick={() => onEditar({ tipo: "fondo" })} />
        )}
        <div className="relative mx-auto max-w-lg space-y-4 rounded-3xl px-4 py-6 break-words sm:px-8" style={{
          backgroundColor: colorTarjeta && efecto
            ? `color-mix(in srgb, ${colorTarjeta} 80%, transparent)`
            : colorTarjeta,
        }}>
          {onEditar && (
            <button type="button" aria-label="Editar fondo del contenido" className="absolute inset-0 cursor-pointer rounded-3xl focus-visible:outline-2" onClick={() => onEditar({ tipo: "main" })} />
          )}
          {(iniciales || fotoUrl || onEditar) && (
            <div className="pointer-events-none relative mb-6 flex justify-center">
              {onEditar ? <button type="button" aria-label="Editar foto de perfil" className={`pointer-events-auto ${editable} rounded-full`} onClick={() => onEditar({ tipo: "foto" })}>{foto}</button> : foto}
            </div>
          )}
          {bloques.map((bloque) => {
            if (!bloque.texto.trim() && !onEditar) return null;
            const editar = () => onEditar?.({ tipo: "bloque", id: bloque.id });

            if (bloque.tipo !== "enlace") {
              const Tag = bloque === titulo ? "h1" : bloque.tipo === "titulo" ? "h2" : "p";
              const clase = Tag === "h1" ? "text-4xl font-bold tracking-tight"
                : Tag === "h2" ? "text-xl font-semibold" : "whitespace-pre-wrap pb-3 opacity-90";
              return (
                <Tag key={bloque.id} className={`relative pointer-events-none ${clase}`}>
                  {onEditar
                    ? <button type="button" className={`pointer-events-auto ${editable}`} onClick={editar}>{bloque.texto || "Editar texto"}</button>
                    : bloque.texto}
                </Tag>
              );
            }

            return <EnlacePerfil key={bloque.id} bloque={bloque} vistaPrevia={vistaPrevia}
              editar={onEditar ? editar : undefined}
              editarIcono={onEditar ? () => onEditar({ tipo: "bloque", id: bloque.id, galeria: true }) : undefined}
              registrarClick={slugMedido ? () => registrarEvento(slugMedido, bloque.id) : undefined} />;
          })}
          {!(plusActivo && diseno.ocultarCredito) && <footer className="relative flex justify-center pt-20 sm:pt-28">
            <a href="https://linkes.bio/" target={vistaPrevia ? "_blank" : undefined}
              rel={vistaPrevia ? "noopener noreferrer" : undefined}
              className="inline-flex items-center gap-2 rounded-full bg-slate-950/80 px-4 py-2 text-xs font-medium text-white hover:bg-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-linkes.bio/favicon-32x32.png" alt="" width={18} height={18} />
              Creado con Linkes.bio
            </a>
          </footer>}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 break-words p-8 text-center">
      {bloques.map((bloque) => {
        if (onEditar) {
          const contenido = bloque.texto || (bloque.tipo === "enlace" ? "Editar enlace" : "Editar texto");
          const clase = bloque.tipo === "titulo" ? "text-3xl font-bold" : bloque.tipo === "texto"
            ? "whitespace-pre-wrap" : "rounded-xl bg-green-600 px-5 py-3 font-semibold text-white";
          return (
            <div key={bloque.id}>
              <button type="button" onClick={() => onEditar({ tipo: "bloque", id: bloque.id })}
                className={`min-h-11 max-w-full rounded-lg focus-visible:outline-2 hover:outline-1 ${clase}`}>
                {contenido}
              </button>
            </div>
          );
        }
        if (!bloque.texto.trim()) return null;

        if (bloque.tipo === "titulo") {
          return <h1 key={bloque.id} className="text-3xl font-bold">{bloque.texto}</h1>;
        }

        if (bloque.tipo === "texto") {
          return <p key={bloque.id} className="whitespace-pre-wrap">{bloque.texto}</p>;
        }

        const href = enlaceHttps(bloque.url);
        const clase = "inline-flex rounded-xl bg-green-600 px-5 py-3 font-semibold text-white";
        if (vistaPrevia) return <div key={bloque.id}><span className={clase}>{bloque.texto}</span></div>;
        if (!href) return null;
        return <div key={bloque.id}><a href={href} onClick={() => { if (slugMedido) registrarEvento(slugMedido, bloque.id); }} className={clase}>{bloque.texto}</a></div>;
      })}
    </div>
  );
}
