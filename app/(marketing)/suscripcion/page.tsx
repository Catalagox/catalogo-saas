
import Link from "next/link";
import type { Metadata } from "next";
import { createPageMetadata } from "@/components/marketing/seo/metadata";
import SuscripcionClient from "@/components/marketing/suscripcion/SuscripcionClient";



const tienda: Metadata = createPageMetadata({
  title: "Planes y Precios",

  description:
    "Conoce los planes Basic y Pro de Linkes.bio. Crea tu tienda online, publica hasta 300 productos y recibe pedidos de tus clientes por WhatsApp.",

  path: "/suscripcion",

  keywords: [
    "planes Linkes.bio",
    "precios Linkes.bio",
    "planes de tienda online",
    "precio tienda online",
    "plan Basic",
    "plan Pro",
    "plataforma ecommerce",
    "tienda virtual para emprendedores",
  ],
});

export const metadata = tienda;
export default function SuscripcionPage() {
  return <>
    <div className="bg-black pt-28 text-center text-white"><Link className="underline" href="/suscripcion/perfiles">Ver planes de perfil</Link></div>
    <SuscripcionClient />
  </>;
}
