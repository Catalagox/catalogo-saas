import { PaginaSeo } from "@/components/marketing/seo/DatosSeo";
import { accesoLinkes } from "@/lib/sitios/acceso-linkes";
import { origenCuenta } from "@/lib/sitios/origen-cuenta";
import type { Metadata } from "next";
import { DOMINIO_LINKES } from "@/lib/sitios/direccion-publica";
import PortadaLinkes from "./linkes/PortadaLinkes";
import VentajasLinkes from "./linkes/VentajasLinkes";
import PasosLinkes from "./linkes/PasosLinkes";
import PublicoLinkes from "./linkes/PublicoLinkes";
import PreguntasLinkes from "./linkes/PreguntasLinkes";
import RegistroLinkes from "./linkes/RegistroLinkes";

const titulo = "Link en bio gratis para Instagram y TikTok | Linkes.bio";
const descripcion = "Crea gratis tu perfil de enlaces. Reúne Instagram, TikTok, WhatsApp y tu web en una sola dirección para compartir en tu bio.";
const base = `https://${DOMINIO_LINKES}`;
const imagen = `${base}/logo-linkes.bio/linkes-social-v1.jpg`;
export const metadataLinkes: Metadata = {
  metadataBase: new URL(base),
  title: { absolute: titulo },
  description: descripcion,
  applicationName: "Linkes.bio",
  authors: [{ name: "Linkes.bio" }], creator: "Linkes.bio", publisher: "Linkes.bio",
  keywords: ["link en bio", "perfil de enlaces", "enlace para Instagram", "todos mis enlaces", "crear perfil gratis"],
  alternates: { canonical: base + "/perfil" },
  openGraph: { title: titulo, description: descripcion, url: base + "/perfil", siteName: "Linkes.bio", locale: "es_AR", type: "website", images: [{ url: imagen, width: 1200, height: 630, alt: "Logotipo de Linkes.bio" }] },
  twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: [imagen] },
  icons: { icon: [{ url: "/logo-linkes.bio/favicon.ico?v=20261215" }, { url: "/logo-linkes.bio/favicon-32x32.png?v=20261215", sizes: "32x32", type: "image/png" }, { url: "/logo-linkes.bio/favicon-16x16.png?v=20261215", sizes: "16x16", type: "image/png" }], shortcut: "/logo-linkes.bio/favicon.ico?v=20261215", apple: "/logo-linkes.bio/apple-touch-icon.png?v=20261215" },
  manifest: "/logo-linkes.bio/site.webmanifest?v=20261215",
  appleWebApp: { capable: true, title: "Linkes.bio", statusBarStyle: "default" },
  robots: { index: true, follow: true },
};

export default async function InicioLinkes() {
  const registro = (await origenCuenta()) + accesoLinkes();

  return (
    <div className="bg-[#f3f9f4] pt-16 text-[#14251c]">
      <PaginaSeo ruta="/perfil" nombre="Perfil de enlaces" />
      <PortadaLinkes registro={registro} />
      <VentajasLinkes />
      <PasosLinkes />
      <PublicoLinkes />
      <PreguntasLinkes />
      <RegistroLinkes registro={registro} />
    </div>
  );
}
