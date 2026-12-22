
import { PaginaSeo } from "@/components/marketing/seo/DatosSeo";
import Link from "next/link";
import type { Metadata } from "next";
import { createPageMetadata } from "@/components/marketing/seo/metadata";
import SuscripcionClient from "@/components/marketing/suscripcion/SuscripcionClient";



const tienda: Metadata = createPageMetadata({
  title: "Planes y precios para tu tienda online | Linkes.bio",

  description:
    "Compara los planes de tienda online de Linkes.bio. Publica tu catálogo digital, organiza el stock y recibe pedidos por WhatsApp sin comisiones por venta.",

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
    <PaginaSeo ruta="/suscripcion" nombre="Planes de tienda online" />
    <div className="bg-black pt-28 text-center text-white"><div className="flex flex-wrap justify-center gap-5"><Link className="underline" href="/suscripcion/perfiles">Ver planes de perfil</Link><Link className="underline" href="/dashboard/sitios">Mis sitios</Link></div></div>
    <SuscripcionClient />
  </>;
}
