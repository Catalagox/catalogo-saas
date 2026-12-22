"use client";
import { useRouter } from "next/navigation";
import GaleriaAlta, { type PlantillaAlta } from "@/components/auth/GaleriaAlta";
import { guardarTipoActivo, type TipoSitio } from "@/lib/sitios/seleccion";

export default function GaleriaDashboard({tipoSitio,categoriaInicial,otroExiste,otroPendiente,puedeCrear}:{
  tipoSitio:TipoSitio;
  categoriaInicial:"todas"|"paginas"|"tiendas";
  otroExiste:boolean;
  otroPendiente:boolean;
  puedeCrear:boolean;
}) {
  const router = useRouter();
  const otroTipo:TipoSitio = tipoSitio==="tienda"?"pagina_web":"tienda";
  function elegir(plantilla: PlantillaAlta) {
    const esPagina = plantilla === "bienvenida" || typeof plantilla === "object";
    if (esPagina !== (tipoSitio === "pagina_web")) return;
    const id = typeof plantilla === "object" ? plantilla.id : plantilla;
    router.push(esPagina ? `/dashboard/editor?plantilla=${encodeURIComponent(id)}` : `/dashboard/tienda-online?plantilla=${encodeURIComponent(id)}#plantillas-disponibles`);
  }
  const accion = otroExiste || puedeCrear ? {
    texto: otroExiste ? (otroTipo==="tienda"?"Cambiar a mi tienda":"Cambiar a mi perfil") : (otroTipo==="tienda"?"Crear tienda":"Crear perfil"),
    ejecutar: () => {
      if (!otroExiste) { window.location.assign("/onboarding?nuevo="+otroTipo); return; }
      guardarTipoActivo(otroTipo);
      window.location.assign(otroPendiente ? "/suscripcion" : "/dashboard/plantillas?tipo="+(otroTipo==="tienda"?"tiendas":"paginas"));
    }
  } : undefined;
  return <GaleriaAlta key={categoriaInicial} contextoDashboard={tipoSitio} categoriaInicial={categoriaInicial} onElegir={elegir} accionOtroTipo={accion}/>;
}
