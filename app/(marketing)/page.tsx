import type { Metadata } from "next";
import Hero from "@/components/marketing/Hero";
import RedirectIfLoggedIn from "@/components/marketing/auth/RedirectIfLoggedIn";
import { createPageMetadata } from "@/components/marketing/seo/metadata";

export const metadata: Metadata = {
  ...createPageMetadata({
    title: "Crea tu página web en minutos | Linkes.bio",

    description:
      "Crea una página web sin programar con Linkes.bio. Elige una plantilla para presentar tus servicios o reúne tus redes y contactos en un perfil de enlaces.",

    path: "/",

    image: "/logo-linkes.bio/linkes-social-v1.jpg",
    imageDimensions: { width: 1200, height: 630 },
    imageAlt: "Logotipo de Linkes.bio",
  }),
  keywords: ["crear página web gratis", "página web de servicios", "perfil de enlaces", "plantillas de páginas web", "crear sitio web para mi negocio"],
};

export default function Home() {
  return (
    <>
      <RedirectIfLoggedIn />

      <div className="relative min-h-screen w-full overflow-hidden bg-white">
        <Hero />
      </div>
    </>
  );
}
