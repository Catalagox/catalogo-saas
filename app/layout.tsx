import Presencia from "@/components/analitica/Presencia";
import Medicion from "@/components/analitica/Medicion";
import AvisoPreferencias from "@/components/marketing-correo/AvisoPreferencias";
import "./globals.css";
import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { metadataLinkes } from "@/components/marketing/InicioLinkes";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL("https://linkes.bio"),
  title: "Linkes.bio | Páginas web, perfiles y tiendas online",
  description: "Crea tu página, reúne tus enlaces o vende con una tienda online en Linkes.bio.",
  applicationName: "Linkes.bio",
  icons: metadataLinkes.icons,
  manifest: metadataLinkes.manifest,
  appleWebApp: metadataLinkes.appleWebApp,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className={inter.className}>
        {children}
        <Presencia />
        <Medicion />
        <AvisoPreferencias />
      </body>
    </html>
  );
}
