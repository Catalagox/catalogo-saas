"use client";
import { useRouter } from "next/navigation";
import GaleriaAlta, { type PlantillaAlta } from "@/components/auth/GaleriaAlta";

export default function GaleriaDashboard({tipoSitio,categoriaInicial}:{
  tipoSitio:"pagina_web"|"tienda";
  categoriaInicial:"todas"|"paginas"|"tiendas";
}) {
  const router = useRouter();
  function elegir(plantilla: PlantillaAlta) {
    const esPagina = plantilla === "bienvenida" || typeof plantilla === "object";
    // Nunca cambia el tipo de sitio ni inicia un cobro desde una vista previa.
    if (esPagina !== (tipoSitio === "pagina_web")) return;
    const id = typeof plantilla === "object" ? plantilla.id : plantilla;
    router.push(esPagina ? `/dashboard/editor?plantilla=${encodeURIComponent(id)}` : `/dashboard/tienda-online?plantilla=${encodeURIComponent(id)}#plantillas-disponibles`);
  }
  return <GaleriaAlta key={categoriaInicial} contextoDashboard={tipoSitio} categoriaInicial={categoriaInicial} onElegir={elegir}/>;
}
