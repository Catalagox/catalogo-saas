import { accesoLinkes } from "@/lib/sitios/acceso-linkes";
import { origenCuenta } from "@/lib/sitios/origen-cuenta";
import type { Metadata } from "next";
import SantaVolando from "@/components/navidad/SantaVolando";
import { DOMINIO_LINKES } from "@/lib/sitios/direccion-publica";
import PortadaLinkes from "./linkes/PortadaLinkes";
import VentajasLinkes from "./linkes/VentajasLinkes";
import PasosLinkes from "./linkes/PasosLinkes";
import PublicoLinkes from "./linkes/PublicoLinkes";
import PreguntasLinkes from "./linkes/PreguntasLinkes";
import RegistroLinkes from "./linkes/RegistroLinkes";

const titulo = "Linkes.bio | Todos tus enlaces en un solo lugar";
const descripcion = "Crea gratis tu perfil de enlaces. Reúne Instagram, TikTok, WhatsApp y tu web en una sola dirección para compartir en tu bio.";
const base = `https://${DOMINIO_LINKES}`;
const imagen = `${base}/plantillas/perfil-enlaces-miniatura.webp`;
export const metadataLinkes: Metadata = {
  metadataBase: new URL(base),
  title: { absolute: titulo },
  description: descripcion,
  applicationName: "Linkes.bio",
  authors: [{ name: "Linkes.bio" }], creator: "Linkes.bio", publisher: "Linkes.bio",
  keywords: ["link en bio", "perfil de enlaces", "enlace para Instagram", "todos mis enlaces", "crear perfil gratis"],
  alternates: { canonical: base },
  openGraph: { title: titulo, description: descripcion, url: base, siteName: "Linkes.bio", locale: "es_AR", type: "website", images: [{ url: imagen, width: 1100, height: 688, alt: "Ejemplo de un perfil de enlaces" }] },
  twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: [imagen] },
  icons: { icon: [{ url: "/logo-linkes.bio/favicon.ico" }, { url: "/logo-linkes.bio/favicon-32x32.png", sizes: "32x32", type: "image/png" }, { url: "/logo-linkes.bio/favicon-16x16.png", sizes: "16x16", type: "image/png" }], shortcut: "/logo-linkes.bio/favicon.ico", apple: "/logo-linkes.bio/apple-touch-icon.png" },
  manifest: "/logo-linkes.bio/site.webmanifest",
  appleWebApp: { capable: true, title: "Linkes.bio", statusBarStyle: "default" },
  robots: { index: true, follow: true },
};

export default async function InicioLinkes() {
  const registro = (await origenCuenta()) + accesoLinkes();

  return (
    <div className="bg-[#f3f9f4] pt-16 text-[#14251c]">
      <SantaVolando decoracion="portada" />
      <PortadaLinkes registro={registro} />
      <VentajasLinkes />
      <PasosLinkes />
      <PublicoLinkes />
      <PreguntasLinkes />
      <RegistroLinkes registro={registro} />
    </div>
  );
}
