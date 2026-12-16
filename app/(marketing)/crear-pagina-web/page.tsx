
import { PaginaSeo } from "@/components/marketing/seo/DatosSeo";
import type { Metadata } from "next";
import HeroPaginaWeb from "@/components/marketing/crear-pagina-web/HeroPaginaWeb";
import { createPageMetadata } from "@/components/marketing/seo/metadata";
import BeneficiosPaginaWeb from "@/components/marketing/crear-pagina-web/BeneficiosPaginaWeb";

export const metadata: Metadata = createPageMetadata({
  title: "Crea una página web para tu negocio sin programar | Linkes.bio",

  description:
    "Crea tu propia página web sin programar. Presenta tu negocio, muestra tus servicios y comparte tus datos de contacto con Linkes.bio.",

  path: "/crear-pagina-web",

  keywords: [
    "crear página web",
    "crear página web para negocio",
    "página web para empresas",
    "página web profesional",
    "crear sitio web",
    "páginas web para emprendedores",
    "página web para servicios",
  ],

  image: "/logo-linkes.bio/linkes-social-v1.jpg",

  imageAlt: "Linkes.bio - Crea páginas web para negocios",
});

export default function CrearPaginaWeb() {
  return (
    <main className="min-h-screen w-full overflow-hidden">
      <PaginaSeo ruta="/crear-pagina-web" nombre="Crear una página web" />
      <HeroPaginaWeb />
      <BeneficiosPaginaWeb />
    </main>
  );
}
