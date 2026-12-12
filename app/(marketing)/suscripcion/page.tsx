
import { origenCuenta } from "@/lib/sitios/origen-cuenta";
import type { Metadata } from "next";
import { createPageMetadata } from "@/components/marketing/seo/metadata";
import SuscripcionClient from "@/components/marketing/suscripcion/SuscripcionClient";

import AccionesPerfilPlus from "@/components/marketing/suscripcion/AccionesPerfilPlus";

const tienda: Metadata = createPageMetadata({
  title: "Planes y Precios",

  description:
    "Conoce los planes Basic y Pro de Catalagox. Crea tu tienda online, publica hasta 300 productos y recibe pedidos de tus clientes por WhatsApp.",

  path: "/suscripcion",

  keywords: [
    "planes Catalagox",
    "precios Catalagox",
    "planes de tienda online",
    "precio tienda online",
    "plan Basic",
    "plan Pro",
    "plataforma ecommerce",
    "tienda virtual para emprendedores",
  ],
});

export async function generateMetadata(): Promise<Metadata> {
  if (!(await origenCuenta())) return tienda;
  const title = "Planes para tu perfil | Linkes.bio";
  const description = "Crea tu perfil gratis o elige Perfil Plus para consultar visitas y clics por enlace.";
  const url = "https://linkes.bio/suscripcion";
  return { title: { absolute: title }, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Linkes.bio" } };
}

export default async function SuscripcionPage() {
  const cuenta = await origenCuenta();
  if (!cuenta) return <SuscripcionClient />;
  return <AccionesPerfilPlus activo={false} tieneCliente={false} cuenta={cuenta} />;
}
