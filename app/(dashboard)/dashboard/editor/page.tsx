import { urlPublica } from "@/lib/sitios/direccion-publica";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cargarBloques, enlaceHttps, esBienvenidaServicios, esPerfilEnlaces, leerDisenoPerfil, type BloqueSitio } from "@/lib/sitios/bloques";
import { crearBloquesBienvenida } from "@/lib/sitios/bienvenida";
import FormularioBienvenida from "./FormularioBienvenida";

export default async function EditorPagina({
  searchParams,
}: {
  searchParams: Promise<{ alta?: string; plantilla?: string }>;
}) {
  const { alta, plantilla } = await searchParams;
  const supabase = await createClient();
  const { data: { user }, error: errorSesion } = await supabase.auth.getUser();

  if (errorSesion || !user) {
    redirect("/auth?redirect=%2Fdashboard%2Feditor");
  }

  const { data: sitio, error: errorSitio } = await supabase
    .from("catalogos")
    .select("id, nombre, slug, pais_code, formato_enlace_publico, dominio_enlace_publico")
    .eq("user_id", user.id)
    .eq("tipo_sitio", "pagina_web")
    .maybeSingle();

  if (errorSitio) throw new Error("No pudimos cargar tu sitio.");
  if (!sitio) redirect("/dashboard/sitios");

  const { data: borrador, error: errorBorrador } = await supabase
    .from("sitio_borradores")
    .select("titulo, texto_boton, url_boton, bloques")
    .eq("catalogo_id", sitio.id)
    .maybeSingle();

  if (errorBorrador) throw new Error("No pudimos cargar el borrador.");

  const { data: publicacion } = sitio.slug
    ? await supabase.rpc("obtener_bloques_publicados", { p_slug: sitio.slug }).maybeSingle()
    : { data: null };

  const guardado = cargarBloques(borrador ?? { titulo: sitio.nombre, texto_boton: "", url_boton: "" });
  let inicial = guardado;
  if (plantilla && /^[a-z0-9-]{1,80}$/.test(plantilla)) {
    const { data: elegida, error: errorPlantilla } = plantilla === "bienvenida"
      ? { data: null, error: null }
      : await supabase.from("plantillas_pagina").select("bloques").eq("id", plantilla).maybeSingle();

    if (errorPlantilla || (!elegida && plantilla !== "bienvenida")) redirect("/dashboard/plantillas");

    const modelo = cargarBloques({ bloques: elegida?.bloques, titulo: sitio.nombre, texto_boton: "", url_boton: "" });
    const nuevoPerfil = esPerfilEnlaces(modelo);
    if (plantilla === "bienvenida" && !esBienvenidaServicios(guardado)) {
      const contenidoMinimo = guardado.length === 1 && guardado[0].tipo === "titulo" && guardado[0].texto === sitio.nombre;
      if (!borrador || contenidoMinimo) {
        inicial = crearBloquesBienvenida();
      } else {
        const indiceTitulo = guardado.findIndex((bloque) => bloque.tipo === "titulo" && !bloque.rol);
        const origen: BloqueSitio[] = indiceTitulo < 0
          ? [{ id: "bienvenida-titulo", tipo: "titulo", texto: sitio.nombre }, ...guardado.slice(0, 19)]
          : guardado;
        inicial = origen.map(({ estilo, disenoPerfil, ...bloque }, indice) => ({
          ...bloque,
          ...(indice === Math.max(0, indiceTitulo) ? { estilo: "bienvenida-servicios" as const } : {}),
        }));
      }
    } else if (!borrador && nuevoPerfil) {
      const primerTitulo = modelo.findIndex((bloque) => bloque.tipo === "titulo");
      inicial = modelo.map((bloque, indice) => indice === primerTitulo
        ? { ...bloque, texto: sitio.nombre }
        : bloque);
    } else if (nuevoPerfil !== esPerfilEnlaces(guardado)) {
      const origen: BloqueSitio[] = guardado.some((bloque) => bloque.tipo === "titulo" && bloque.texto.trim())
        ? guardado : [{ id: "titulo-sitio", tipo: "titulo" as const, texto: sitio.nombre }, ...guardado];
      inicial = origen.map((bloque) => {
        const copia = { ...bloque };
        delete copia.estilo;
        delete copia.rol;
        return copia;
      });
      if (nuevoPerfil) {
        inicial[0] = {
          ...inicial[0],
          estilo: "perfil-enlaces",
          disenoPerfil: inicial.find((bloque) => bloque.disenoPerfil)?.disenoPerfil ?? leerDisenoPerfil(modelo),
        };
      }
    }
  }

  const { data: plan } = await supabase.from("perfil_plus_acceso").select("vence_el").eq("catalogo_id", sitio.id).maybeSingle();

  const identidadGoogle = user.identities?.find((identidad) => identidad.provider === "google");
  const fotoGoogle = identidadGoogle?.identity_data?.avatar_url ?? identidadGoogle?.identity_data?.picture;

  return (
    <FormularioBienvenida
      key={`${sitio.id}:${plantilla ?? ""}`}
      sitioId={sitio.id}
      plusActivo={Boolean(plan?.vence_el && Date.parse(plan.vence_el) > Date.now())}
      nombre={sitio.nombre}
      pais={sitio.pais_code}
      rutaPublicada={publicacion && sitio.slug ? urlPublica(sitio.slug, true, sitio.formato_enlace_publico, sitio.dominio_enlace_publico) : undefined}
      fotoCuenta={typeof fotoGoogle === "string" ? enlaceHttps(fotoGoogle) : null}
      mostrarPasoAlta={alta === "1"}
      tieneBorrador={borrador !== null}
      inicial={inicial}
      borradorInicial={guardado}
    />
  );
}
