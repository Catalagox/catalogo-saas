import type { Metadata } from "next";
import { headers } from "next/headers";
import InicioLinkes, { metadataLinkes } from "@/components/marketing/InicioLinkes";
import { DOMINIO_LINKES } from "@/lib/sitios/direccion-publica";
import Hero from "@/components/marketing/Hero";
import RedirectIfLoggedIn from "@/components/marketing/auth/RedirectIfLoggedIn";
import { createPageMetadata } from "@/components/marketing/seo/metadata";

const metadataCatalagox: Metadata = {
  ...createPageMetadata({
    title: "Crea tu página web en minutos | Catalagox",

    description:
      "Crea una página web sin programar con Catalagox. Elige una plantilla para presentar tus servicios o reúne tus redes y contactos en un perfil de enlaces.",

    path: "/",

    image: "/plantillas/perfil-enlaces-miniatura.webp",
    imageDimensions: { width: 1100, height: 688 },
    imageAlt: "Vista previa de un perfil de enlaces creado con Catalagox",
  }),
  keywords: ["crear página web gratis", "página web de servicios", "perfil de enlaces", "plantillas de páginas web", "crear sitio web para mi negocio"],
};

async function esLinkes() {
  const host = (await headers()).get("host");
  return host?.toLowerCase().split(":")[0] === DOMINIO_LINKES;
}

export async function generateMetadata() {
  return await esLinkes() ? metadataLinkes : metadataCatalagox;
}

export default async function Home() {
  if (await esLinkes()) return <InicioLinkes />;


  return (
    <>
      <RedirectIfLoggedIn />

      <div className="relative min-h-screen w-full overflow-hidden bg-white">
        <Hero />
      </div>
    </>
  );
}
