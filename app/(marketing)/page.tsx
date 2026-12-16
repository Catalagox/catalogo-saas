import { MarcaSeo } from "@/components/marketing/seo/DatosSeo";
import type { Metadata } from "next";
import Hero from "@/components/marketing/Hero";
import RedirectIfLoggedIn from "@/components/marketing/auth/RedirectIfLoggedIn";
import { createPageMetadata } from "@/components/marketing/seo/metadata";

export const metadata: Metadata = {
  ...createPageMetadata({
    title: "Crea tu página web gratis o abre tu tienda online | Linkes.bio",

    description:
      "Crea gratis un perfil de enlaces o una página para tu negocio. Con los planes de tienda puedes publicar tu catálogo digital y recibir pedidos por WhatsApp.",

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
      <MarcaSeo />
      <RedirectIfLoggedIn />

      <div className="relative min-h-screen w-full overflow-hidden bg-white">
        <Hero />
      </div>
    </>
  );
}
