import { revalidateTag } from "next/cache";
import { urlPublica } from "@/lib/sitios/direccion-publica";
import { NextResponse } from "next/server";
import { adminPerfil, sitioPaginaDeSesion } from "@/lib/perfil-plus/servidor";
import { cargarBloques, leerDisenoPerfil } from "@/lib/sitios/bloques";

export async function POST() {
  try {
    const cuenta = await sitioPaginaDeSesion();
    if (!cuenta) {
      return NextResponse.json({ error: "Inicia sesión para publicar tu página." }, { status: 401 });
    }

    const { supabase, sitio } = cuenta;
    const admin = adminPerfil();
    const leerPublicacion = () => admin.from("sitio_publicaciones")
      .select("titulo, texto_boton, url_boton, bloques").eq("catalogo_id", sitio.id).maybeSingle();
    const anterior = await leerPublicacion();

    const { data: slug, error } = await supabase.rpc("publicar_bienvenida", { p_catalogo_id: sitio.id });
    if (error || typeof slug !== "string" || !slug.trim()) throw error ?? new Error("Falta el enlace publicado.");

    // Evitar que un fallo de caché invalide una publicación ya guardada.
    try {
      revalidateTag("seo-perfiles-publicados", { expire: 0 });
    } catch (error) {
      console.error("No se pudo actualizar la caché de perfiles publicados:", error);
    }

    try {
      if (anterior.error) throw anterior.error;
      const ruta = anterior.data && leerDisenoPerfil(cargarBloques(anterior.data)).fotoPlus;
      if (ruta?.startsWith(`${sitio.id}/`)) {
        const [publicacion, borrador] = await Promise.all([
          leerPublicacion(),
          admin.from("sitio_borradores").select("titulo, texto_boton, url_boton, bloques")
            .eq("catalogo_id", sitio.id).maybeSingle(),
        ]);
        if (publicacion.error || borrador.error) throw publicacion.error ?? borrador.error;
        const sigueEnUso = [publicacion.data, borrador.data].some((fila) =>
          fila && leerDisenoPerfil(cargarBloques(fila)).fotoPlus === ruta);
        if (!sigueEnUso && publicacion.data) {
          const { error: errorBorrado } = await admin.storage.from("perfil-plus-fotos").remove([ruta]);
          if (errorBorrado) throw errorBorrado;
        }
      }
    } catch (error) {
      console.error("No se pudo retirar la foto anterior:", error);
    }
    const { data: direccion } = await supabase.from("catalogos").select("formato_enlace_publico, dominio_enlace_publico")
      .eq("id", sitio.id).maybeSingle();
    return NextResponse.json({ slug, primera: !anterior.error && !anterior.data, url: urlPublica(slug, true, direccion?.formato_enlace_publico, direccion?.dominio_enlace_publico) });
  } catch (error) {
    console.error("No se pudo publicar la página:", error);
    return NextResponse.json({ error: "No se pudo publicar la página. Inténtalo de nuevo." }, { status: 500 });
  }
}
