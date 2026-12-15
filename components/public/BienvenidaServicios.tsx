import { Fragment, type CSSProperties } from "react";
import estilos from "./BienvenidaServicios.module.css";
import { ArrowUpRight, BriefcaseBusiness, Plus } from "lucide-react";
import { colorPerfil, enlaceHttps, leerTipografiaBienvenida, type BloqueSitio, type DisenoPerfil, type SeleccionPerfil } from "@/lib/sitios/bloques";
import FondoPlus from "./FondoPlus";
import EnlacePerfil from "./EnlacePerfil";
import { obtenerIconoPerfil } from "./iconosPerfil";
import { imagenPortadaBienvenida, obtenerContenidoBienvenida } from "@/lib/sitios/bienvenida";

const fuentes = { serif: 'Georgia, "Times New Roman", serif', verdana: "Verdana, Geneva, sans-serif" };

export default function BienvenidaServicios({ plusActivo = false, bloques, diseno, vistaPrevia, onEditar, onAgregarServicio, onEditarNombre }: {
  plusActivo?: boolean;
  bloques: BloqueSitio[];
  diseno: DisenoPerfil;
  vistaPrevia: boolean;
  onEditar?: (seleccion: SeleccionPerfil) => void;
  onAgregarServicio?: () => void;
  onEditarNombre?: () => void;
}) {
  const { marca, titulo, descripcion, servicios, enlaces, redes, tituloServicios, tituloRedes } = obtenerContenidoBienvenida(bloques);
  const redesVisibles = redes.filter((bloque) => vistaPrevia || enlaceHttps(bloque.url));
  const contactos = enlaces.filter((bloque) => vistaPrevia || enlaceHttps(bloque.url));
  const tipografia = diseno.tituloBienvenida;
  const estiloTitulo = {
    "--titulo-escritorio": `${tipografia?.tamano ?? 42}px`,
    "--titulo-movil": `${tipografia?.tamanoMovil ?? 24}px`,
    color: tipografia?.color ?? "#c3ee86",
    fontFamily: tipografia?.fuente ? fuentes[tipografia.fuente] : undefined,
    fontWeight: tipografia?.peso ?? 900,
    textTransform: tipografia?.mayusculas === false ? "none" : "uppercase",
    letterSpacing: tipografia?.espaciado === "amplio" ? "0.035em" : tipografia?.espaciado === "normal" ? "0" : "-0.025em",
    textAlign: tipografia?.alineacion === "izquierda" ? "left" : tipografia?.alineacion === "derecha" ? "right" : "center",
  } as CSSProperties;
  const foto = imagenPortadaBienvenida(diseno);
  const interactivo = onEditar ? "cursor-pointer rounded focus-visible:outline-2 hover:underline" : "";
  const temas = {
    azul: { boton: "#234778", contacto: "#e4edf7" },
    terracota: { boton: "#824632", contacto: "#f5e7dd" },
  };
  const tema = diseno.temaBienvenida && temas[diseno.temaBienvenida] || { boton: "#163d2b", contacto: "#deeadb" };
  const adicionales = bloques.filter((bloque) => !bloque.rol && bloque.tipo !== "enlace" && bloque !== titulo && bloque !== descripcion);
  const boton = "inline-flex min-h-11 items-center justify-center gap-2 px-5 py-3 text-center font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163d2b]";

  function estiloTexto(bloque: BloqueSitio | undefined) {
    const t = leerTipografiaBienvenida(bloque?.tipografiaBienvenida);
    if (!t) return undefined;
    return {
      "--bloque-escritorio": t.tamano ? `${t.tamano}px` : "inherit",
      "--bloque-movil": t.tamanoMovil ? `${t.tamanoMovil}px` : t.tamano ? `${t.tamano}px` : "inherit",
      fontFamily: t.fuente ? fuentes[t.fuente] : undefined,
      color: t.color,
      fontWeight: t.peso,
      textTransform: t.mayusculas ? "uppercase" : undefined,
      letterSpacing: t.espaciado === "amplio" ? ".035em" : t.espaciado === "normal" ? "0" : undefined,
      textAlign: t.alineacion === "izquierda" ? "left" : t.alineacion === "derecha" ? "right" : t.alineacion === "centro" ? "center" : undefined,
    } as CSSProperties;
  }

  function texto(bloque: BloqueSitio | undefined, respaldo = "", clase = "") {
    if (!bloque) return respaldo;
    return onEditar
      ? <button type="button" className={`${interactivo} ${clase}`} title={clase ? bloque.texto : undefined} data-bloque-editor={bloque.id} onClick={() => onEditar({ tipo: "bloque", id: bloque.id })}>{bloque.texto || respaldo}</button>
      : bloque.texto;
  }

  function accion(bloque: BloqueSitio) {
    const { Icono } = obtenerIconoPerfil(bloque.icono);
    const estilo = bloque.disenoEnlace;
    const base = colorPerfil(estilo?.color) ?? "var(--bienvenida-boton)";
    const forma = estilo?.forma === "redondo" ? "rounded-full" : estilo?.forma === "cuadrado" ? "rounded-none" : "rounded-xl";
    const clase = `${boton} ${forma}`;
    const colores = !estilo?.color && !estilo?.acabado
      ? { color: colorPerfil(estilo?.colorTexto) ?? "#122923", background: "#fff", border: "1px solid #dfded4" }
      : { color: colorPerfil(estilo?.colorTexto) ?? (estilo?.acabado === "contorno" ? "#122923" : "#fff"),
      background: estilo?.acabado === "contorno" ? "transparent" : estilo?.acabado === "degradado" ? `linear-gradient(140deg, ${base}, #071f24)` : base,
      border: `1px solid ${base}` };
    const estiloIcono = {
      color: colorPerfil(estilo?.colorIcono) ?? "#fff",
      background: colorPerfil(estilo?.fondoIcono) ?? base,
      borderRadius: estilo?.formaIcono === "cuadrado" ? 0 : estilo?.formaIcono === "suave" ? 6 : 999,
    };
    const claseIcono = "grid size-8 shrink-0 place-items-center";
    const icono = <Icono size={17} aria-hidden="true" />;
    const contenido = <><span className={claseIcono} style={estiloIcono}>{icono}</span><span className="min-w-0 break-words"><span className={estilos.tipografia} style={estiloTexto(bloque)}>{bloque.texto}</span></span><ArrowUpRight className="shrink-0" size={15} aria-hidden="true" /></>;
    if (onEditar) return <div className={clase} style={colores}>
      <button type="button" aria-label={`Cambiar icono de ${bloque.texto}`}
        className={`${claseIcono} focus-visible:outline-2`} style={estiloIcono}
        onClick={() => onEditar({ tipo: "bloque", id: bloque.id, galeria: true })}>{icono}</button>
      <button type="button" className="min-h-10 min-w-0 break-words text-left text-sm font-semibold focus-visible:outline-2"
        data-bloque-editor={bloque.id} onClick={() => onEditar({ tipo: "bloque", id: bloque.id })}><span className={estilos.tipografia} style={estiloTexto(bloque)}>{bloque.texto}</span></button>
    </div>;
    const href = enlaceHttps(bloque.url);
    return href && !vistaPrevia ? <a href={href} className={clase} style={colores}>{contenido}</a> : <span className={clase} style={colores}>{contenido}</span>;
  }

  const portada = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={foto} alt="" width={224} height={224} className="size-full object-cover object-center" />
  );
  const espacios = onAgregarServicio ? Math.min(4 - servicios.length, 20 - bloques.length) : 0;
  const tarjetas = diseno.tarjetasBienvenida;
  const relleno = tarjetas?.tamano === "compacto" ? 12 : tarjetas?.tamano === "amplio" ? 24 : 16;
  const separacion = tarjetas?.espacio === "corto" ? 8 : tarjetas?.espacio === "amplio" ? 24 : 14;
  const bordeTarjeta = tarjetas?.estilo === "plana" ? "border-transparent" : "border-[#dfded4]";
  const sombraTarjeta = tarjetas?.estilo === "elevada" ? "shadow-md" : "";
  const estiloIconoServicio = { backgroundColor: tarjetas?.icono ?? "var(--bienvenida-boton)" };
  const marco = "relative mx-auto -mt-24 block size-44 shrink-0 overflow-hidden rounded-full border-[6px] border-white bg-[var(--bienvenida-contacto)] shadow-xl ring-1 ring-[#18332e]/10 focus-visible:outline-2 focus-visible:outline-offset-4 @min-[700px]:size-52";

  return (
    <div className={`@container flex w-full flex-1 flex-col ${estilos.plantilla}`}
      onClick={onEditar ? (evento) => {
        const objetivo = evento.target;
        if (!(objetivo instanceof Element) || objetivo.closest("button, a, [data-editar-contenido]")) return;
        onEditar({ tipo: objetivo.closest("header") ? "fondo" : "main" });
      } : undefined}
      style={{ fontFamily: diseno.fuenteBienvenida ? fuentes[diseno.fuenteBienvenida] : undefined, backgroundColor: diseno.fondoMain ?? "#ffffff", color: diseno.texto ?? "#122923", "--bienvenida-boton": tema.boton, "--bienvenida-contacto": tema.contacto } as CSSProperties}>
      <article className="relative isolate flex w-full flex-1 flex-col">
        {plusActivo && <FondoPlus efecto={diseno.animacion} />}
        <header className="relative isolate overflow-hidden px-5 pb-32 pt-8 @min-[700px]:pb-36 @min-[700px]:pt-12 text-center text-white sm:px-9" style={{ backgroundColor: diseno.fondo ?? "#071f24" }}>
          {plusActivo && <FondoPlus efecto={diseno.animacion} />}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-45 [background-image:radial-gradient(circle,#86dabb_1px,transparent_1.5px)] [background-position:center_bottom] [background-size:13px_13px] [mask-image:linear-gradient(0deg,black,transparent_75%)]" />
          {onEditar && <button type="button" aria-label="Editar fondo del encabezado"
            className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px]"
            onClick={() => onEditar({ tipo: "fondo" })} />}
          <h1 className={`relative mx-auto w-full max-w-5xl break-words leading-tight ${estilos.titulo}`} style={estiloTitulo}>
            {texto(titulo)}
          </h1>
        </header>
        {onEditar ? (
          <button type="button" data-bloque-editor="foto" aria-label="Cambiar imagen de portada" className={marco} onClick={() => onEditar({ tipo: "foto" })}>{portada}</button>
        ) : <div className={marco}>{portada}</div>}
        <section className="mx-auto w-full max-w-3xl px-5 pb-5 pt-5 text-center sm:px-8">
          {(marca?.texto.trim() || titulo?.texto.trim() || onEditarNombre) && (
            <h2 className="break-words text-2xl font-black tracking-tight" style={estiloTexto(marca)}><span className={estilos.tipografia}>
              {onEditarNombre ? <button type="button" aria-label="Editar nombre debajo de la foto" className={interactivo} onClick={onEditarNombre}>
                {marca?.texto.trim() || "Agregar nombre"}
              </button> : marca?.texto.trim() || titulo?.texto.trim()}
            </span></h2>
          )}
          {descripcion && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed opacity-80 sm:text-base" style={estiloTexto(descripcion)}><span className={estilos.tipografia}>{texto(descripcion)}</span></p>}
          {contactos.length > 0 && (
            <div id="contacto" className="mt-5 flex flex-wrap justify-center gap-2">
              {contactos.map((bloque) => <span key={bloque.id} className="max-w-full">{accion(bloque)}</span>)}
            </div>
          )}
        </section>
      {adicionales.length > 0 && <section className="mx-auto max-w-6xl space-y-3 px-5 py-5 sm:px-8">
        {adicionales.map((bloque) => bloque.tipo === "titulo"
          ? <h2 key={bloque.id} className="text-2xl font-bold" style={estiloTexto(bloque)}><span className={estilos.tipografia}>{texto(bloque)}</span></h2>
          : <p key={bloque.id} className="whitespace-pre-wrap" style={estiloTexto(bloque)}><span className={estilos.tipografia}>{texto(bloque)}</span></p>)}
      </section>}
      {(diseno.redesPrimeroBienvenida ? ["redes", "servicios"] : ["servicios", "redes"]).map((seccion) => (
        <Fragment key={seccion}>{seccion === "servicios" ? (
          (servicios.length > 0 || espacios > 0 || (onEditar && tituloServicios)) && <section id="servicios" className="@container mx-auto w-full max-w-6xl px-5 py-6 sm:px-8">
        {tituloServicios ? <h2 className={`mb-4 text-lg font-bold ${estilos.tituloSeccion}`} style={estiloTexto(tituloServicios)}><span className={estilos.tipografia}>{texto(tituloServicios, "Editar título de servicios")}</span></h2>
          : !diseno.titulosBienvenidaEditables && <h2 className={`mb-4 text-lg font-bold ${estilos.tituloSeccion}`}>Nuestros servicios</h2>}
        <ul className="grid" style={{
          gap: separacion,
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, max(200px, calc((100% - " + (3 * separacion) + "px) / 4))), 1fr))",
        }}>
          {servicios.map((servicio) => {
            const Icono = servicio.icono ? obtenerIconoPerfil(servicio.icono).Icono : BriefcaseBusiness;
            return <li key={servicio.id} data-bloque-editor={onEditar ? servicio.id : undefined} data-editar-contenido onClick={onEditar ? (evento) => {
              if (evento.target instanceof Element && !evento.target.closest("button, a")) onEditar({ tipo: "bloque", id: servicio.id });
            } : undefined} className={`flex items-start gap-3 rounded-2xl border font-semibold ${bordeTarjeta} ${sombraTarjeta} ${estilos.tarjeta}`}
              style={{ backgroundColor: tarjetas?.fondo ?? "#ffffff", color: tarjetas?.texto ?? "#122923", padding: relleno }}>
            {onEditar ? (
              <button type="button" aria-label={`Cambiar icono de ${servicio.texto}`}
                className="grid size-11 shrink-0 place-items-center rounded-full text-white focus-visible:outline-2" style={estiloIconoServicio}
                onClick={() => onEditar({ tipo: "bloque", id: servicio.id, galeria: true })}><Icono size={19} aria-hidden="true" /></button>
            ) : <span className="grid size-11 shrink-0 place-items-center rounded-full text-white" style={estiloIconoServicio}><Icono size={19} aria-hidden="true" /></span>}
            <div className={`min-w-0 flex-1 break-words ${estilos.textoTarjeta}`}>
              <div style={estiloTexto(servicio)} className={estilos.tipografia}>{onEditar ? texto(servicio, "Editar servicio", "block w-full truncate [text-align:inherit]")
                : <p className="truncate" title={servicio.texto}>{servicio.texto}</p>}</div>
              {onEditar ? <button type="button" className="mt-1 block text-left text-sm font-normal opacity-80 hover:underline"
                onClick={() => onEditar({ tipo: "bloque", id: servicio.id })}>{servicio.descripcionServicio || "Agregar descripción"}</button>
                : servicio.descripcionServicio && <p className="mt-1 text-sm font-normal opacity-80">{servicio.descripcionServicio}</p>}
            </div>
          </li>; })}
          {Array.from({ length: Math.max(0, espacios) }, (_, indice) => (
            <li key={`espacio-${indice}`}>
              <button type="button" onClick={onAgregarServicio} className="flex h-full min-h-24 w-full items-center gap-3 rounded-2xl border border-dashed border-[#81988a] bg-white/60 p-5 text-left text-sm font-semibold hover:bg-white focus-visible:outline-2">
                <Plus size={20} aria-hidden="true" /> Agregar servicio
              </button>
            </li>
          ))}
        </ul>
      </section>
        ) : (
          (redesVisibles.length > 0 || (onEditar && tituloRedes)) && (
        <section aria-label="Redes sociales" className="mx-auto w-full max-w-6xl px-5 pb-8 pt-4 sm:px-8">
          {tituloRedes && <h2 className={`mb-4 text-lg font-bold ${estilos.tituloSeccion}`} style={estiloTexto(tituloRedes)}><span className={estilos.tipografia}>{texto(tituloRedes, "Editar título de redes")}</span></h2>}
          <div className="mx-auto grid w-full gap-3 text-center"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, max(280px, calc((100% - 12px) / 2))), 1fr))" }}>
            {redesVisibles.map((bloque) => (
              <EnlacePerfil key={bloque.id} bloque={bloque} vistaPrevia={vistaPrevia} fondoPredeterminado="var(--bienvenida-boton)"
                etiqueta={<span className={`block ${estilos.tipografia}`} style={estiloTexto(bloque)}>{bloque.texto || "Editar enlace"}</span>}
                editar={onEditar ? () => onEditar({ tipo: "bloque", id: bloque.id }) : undefined}
                editarIcono={onEditar ? () => onEditar({ tipo: "bloque", id: bloque.id, galeria: true }) : undefined} />
            ))}
          </div>
        </section>
      )
        )}</Fragment>
      ))}
      {!(plusActivo && diseno.ocultarCredito) && <footer className="mt-auto border-t border-[#dfded4] bg-white/65">
        <div className="mx-auto flex max-w-6xl justify-center px-5 py-5">
          <a href="https://linkes.bio/" target={vistaPrevia ? "_blank" : undefined} rel={vistaPrevia ? "noopener noreferrer" : undefined}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfded4] bg-white px-4 py-2 text-xs font-semibold hover:underline focus-visible:outline-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-linkes.bio/favicon-32x32.png" alt="" width={18} height={18} className="object-contain" />
            Creado con Linkes.bio
          </a>
        </div>
      </footer>}
      </article>
    </div>
  );
}
