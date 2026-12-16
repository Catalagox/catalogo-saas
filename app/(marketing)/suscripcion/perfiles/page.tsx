import { PaginaSeo } from "@/components/marketing/seo/DatosSeo";
import AccionesPerfilPlus from "@/components/marketing/suscripcion/AccionesPerfilPlus";
import { createPageMetadata } from "@/components/marketing/seo/metadata";
export const metadata = createPageMetadata({
  title: "Planes para tu perfil | Linkes.bio",
  path: "/suscripcion/perfiles",
  description: "Compara el perfil gratis y Perfil Plus. Consulta visitas y clics por enlace, añade fondos animados y elige un plan mensual o anual.",
});
export default function Planes() {
  return <>
    <PaginaSeo ruta="/suscripcion/perfiles" nombre="Planes para tu perfil" />
    <AccionesPerfilPlus activo={false} tieneCliente={false} publico />
  </>;
}
