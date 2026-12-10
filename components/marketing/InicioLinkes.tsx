import type { Metadata } from "next";
import Image from "next/image";
import { Link2 } from "lucide-react";
import { DOMINIO_CATALAGOX, DOMINIO_LINKES, inicioRegistro } from "@/lib/sitios/direccion-publica";

const titulo = "Linkes | Todos tus enlaces en un solo lugar";
const descripcion = "Crea gratis un perfil con tus redes, WhatsApp y enlaces. Comparte una sola dirección en tu bio.";

export const metadataLinkes: Metadata = {
  title: { absolute: titulo },
  description: descripcion,
  alternates: { canonical: `https://${DOMINIO_LINKES}` },
  openGraph: { title: titulo, description: descripcion, url: `https://${DOMINIO_LINKES}`, siteName: "Linkes" },
};

export default function InicioLinkes() {
  const catalagox = `https://${DOMINIO_CATALAGOX}`;

  return (
    <main className="min-h-dvh bg-[#f3f9f4] text-[#14251c]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <a href="/" className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
          <span className="rounded-full bg-[#a9ef91] p-2"><Link2 size={23} aria-hidden="true" /></span>
          Linkes.bio
        </a>
        <a className="text-sm font-semibold underline-offset-4 hover:underline" href={`${catalagox}/auth`}>Iniciar sesión</a>
      </header>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-12 md:grid-cols-[1.15fr_1fr] md:py-20">
        <div>
          <h1 className="max-w-[12ch] text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-7xl">
            Todos tus enlaces en un solo lugar
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-[#395347]">
            Reúne Instagram, TikTok, WhatsApp y lo que quieras compartir en un perfil. Pon un solo enlace en tu bio.
          </p>
          <a href={catalagox + inicioRegistro("paginas")} className="mt-8 inline-flex rounded-full bg-[#18392a] px-6 py-4 font-bold text-white hover:bg-[#28563f]">
            Crea tu perfil gratis
          </a>
        </div>
        <figure className="mx-auto w-full max-w-sm rounded-[2rem] bg-[#d7f2df] p-6 sm:p-8">
          <Image src="/plantillas/perfil-enlaces-miniatura.webp" alt="Ejemplo de un perfil de enlaces" width={1100} height={688} priority className="mx-auto h-auto w-full rounded-2xl" />
        </figure>
      </section>
      <footer className="mx-auto max-w-6xl border-t border-[#cbded0] px-6 py-6 text-sm">
        <a href={catalagox} className="hover:underline">¿Quieres crear una tienda online? Visita Catalagox</a>
      </footer>
    </main>
  );
}
