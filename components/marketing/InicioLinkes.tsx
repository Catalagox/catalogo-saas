import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Link2, Palette, Smartphone, Share2, Check } from "lucide-react";
import { DOMINIO_CATALAGOX, DOMINIO_LINKES, inicioRegistro } from "@/lib/sitios/direccion-publica";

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

const ventajas = [
  { icono: Link2, titulo: "Un enlace para todo", texto: "Tus redes, WhatsApp, videos y página web juntos. Facilita que encuentren lo que quieren ver." },
  { icono: Palette, titulo: "Un perfil con tu estilo", texto: "Elige una plantilla y presenta tus enlaces con tu nombre, tu descripción y tu identidad." },
  { icono: Smartphone, titulo: "Pensado para el celular", texto: "Una presentación clara para quienes llegan desde Instagram, TikTok o un mensaje." },
  { icono: Share2, titulo: "Compártelo donde quieras", texto: "Pon tu dirección en la bio, en tus publicaciones o envíala directamente a tus contactos." },
];
const preguntas = [
  { pregunta: "¿Qué es un link en bio?", respuesta: "Es una dirección que colocas en tu perfil de una red social. Con Linkes, esa dirección lleva a una página donde reúnes todos los enlaces que quieres compartir." },
  { pregunta: "¿Puedo empezar gratis?", respuesta: "Sí. Puedes crear tu perfil con la plantilla gratuita. Si después necesitas funciones adicionales, podrás revisar las opciones disponibles en tu panel." },
  { pregunta: "¿Necesito saber programar?", respuesta: "No. Elige una plantilla, completa tu información y agrega tus enlaces desde el editor." },
  { pregunta: "¿Qué enlaces puedo agregar?", respuesta: "Puedes compartir tus redes sociales, tu WhatsApp, videos, una página web y otras direcciones que quieras mostrar a tus visitantes." },
  { pregunta: "¿Puedo cambiar los enlaces después?", respuesta: "Sí. Puedes volver al editor para actualizar tu información y publicar los cambios sin tener que compartir una dirección nueva." },
];

export default function InicioLinkes() {
  const catalagox = `https://${DOMINIO_CATALAGOX}`;
  const registro = catalagox + inicioRegistro("paginas");
  const boton = "inline-flex items-center justify-center gap-2 rounded-full bg-[#18392a] px-7 py-4 font-bold text-white transition hover:bg-[#28563f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#18392a]";
  return (
    <div className="min-h-dvh bg-[#f3f9f4] text-[#14251c]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-6 sm:px-6">
        <Link href="/" aria-label="Linkes.bio, inicio" className="shrink-0">
          <Image src="/logo-linkes.bio/logo.png" alt="linkes.bio" width={2172} height={724} unoptimized priority className="h-auto w-[160px] sm:w-[220px]" />
        </Link>
        <nav aria-label="Navegación principal" className="flex items-center gap-6 text-sm font-semibold">
          <a href="#como-funciona" className="hidden hover:underline md:inline">Cómo funciona</a>
          <a href="#preguntas" className="hidden hover:underline md:inline">Preguntas frecuentes</a>
          <a className="underline-offset-4 hover:underline" href={`${catalagox}/auth`}>Iniciar sesión</a>
        </nav>
      </header>
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-10 md:grid-cols-[1.15fr_1fr] md:py-20">
          <div>
            <p className="mb-5 inline-flex rounded-full bg-[#d7f2df] px-4 py-2 text-sm font-semibold">Tu mundo, a un enlace de distancia</p>
            <h1 className="max-w-[12ch] text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl">Todos tus enlaces en un solo lugar</h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-[#395347]">Reúne Instagram, TikTok, WhatsApp y lo que quieras compartir en un perfil. Pon un solo enlace en tu bio y abre la puerta a todo lo que haces.</p>
            <a href={registro} className={`${boton} mt-8`}>Crea tu perfil gratis <ArrowRight size={19} aria-hidden="true" /></a>
            <p className="mt-4 flex items-center gap-2 text-sm text-[#395347]"><Check size={16} aria-hidden="true" />Sin necesidad de programar</p>
          </div>
          <figure className="mx-auto w-full max-w-md rounded-[2rem] bg-[#d7f2df] p-6 sm:p-8">
            <Image src="/plantillas/perfil-enlaces-miniatura.webp" alt="Ejemplo de perfil con botones para redes sociales y una página web" width={1100} height={688} priority className="h-auto w-full rounded-2xl" />
            <figcaption className="mt-4 text-center text-sm text-[#395347]">Una sola página. Muchas formas de conectar.</figcaption>
          </figure>
        </section>
        <section aria-labelledby="beneficios" className="border-y border-[#dbe8de] bg-white px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <h2 id="beneficios" className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">Más fácil encontrarte. Más fácil conectar.</h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-[#395347]">Dale a tus visitantes un punto de partida para descubrir tus contenidos, conocer tu trabajo y ponerse en contacto contigo.</p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{ventajas.map(({ icono: Icono, titulo, texto }) => <article key={titulo} className="rounded-3xl border border-[#dbe8de] p-6"><Icono className="mb-5 text-[#218344]" size={28} aria-hidden="true" /><h3 className="text-lg font-bold">{titulo}</h3><p className="mt-3 text-sm leading-relaxed text-[#395347]">{texto}</p></article>)}</div>
          </div>
        </section>
        <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-8 px-6 py-20">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">De tus ideas a tu bio, en tres pasos</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">{[
            ["Crea tu cuenta", "Regístrate y elige una plantilla de perfil para empezar."],
            ["Hazlo tuyo", "Completa tu nombre y descripción. Agrega y organiza tus enlaces."],
            ["Publica y comparte", "Copia la dirección de tu perfil y colócala en tus redes sociales."],
          ].map(([titulo, texto], i) => <li key={titulo}><span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#d7f2df] font-bold">{i + 1}</span><h3 className="text-xl font-bold">{titulo}</h3><p className="mt-3 leading-relaxed text-[#395347]">{texto}</p></li>)}</ol>
        </section>
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="rounded-[2rem] bg-[#d7f2df] p-8 sm:p-12">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Un espacio para lo que haces</h2>
            <div className="mt-8 grid gap-8 md:grid-cols-3">{[
              ["Creadores de contenido", "Reúne tus videos, redes y proyectos para que tu comunidad siga descubriéndote."],
              ["Profesionales", "Comparte tu portafolio, tus servicios y tus medios de contacto desde un mismo perfil."],
              ["Emprendedores", "Conecta tus redes, tu tienda y WhatsApp para facilitar el siguiente paso de tus clientes."],
            ].map(([titulo, texto]) => <article key={titulo}><h3 className="text-xl font-bold">{titulo}</h3><p className="mt-3 leading-relaxed text-[#395347]">{texto}</p></article>)}</div>
          </div>
        </section>
        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-8 px-6 pb-20">
          <h2 className="mb-8 text-3xl font-extrabold tracking-tight sm:text-4xl">¿Tienes preguntas?</h2>
          {preguntas.map(({ pregunta, respuesta }) => <details key={pregunta} className="border-b border-[#cbded0] py-5"><summary className="cursor-pointer text-lg font-semibold">{pregunta}</summary><p className="mt-4 leading-relaxed text-[#395347]">{respuesta}</p></details>)}
        </section>
        <section className="bg-[#18392a] px-6 py-16 text-center text-white">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Todo lo que compartes empieza aquí</h2>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-[#d7f2df]">Crea tu perfil y haz que tu próximo visitante encuentre sus próximas conexiones.</p>
          <a href={registro} className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#b0f299] px-7 py-4 font-bold text-[#14251c] hover:bg-[#cbfac0]">Empieza gratis <ArrowRight size={19} aria-hidden="true" /></a>
        </section>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-col gap-5 px-6 py-8 text-sm text-[#395347] sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} Linkes.bio</p>
        <div className="flex flex-wrap gap-5"><a href={`${catalagox}/privacidad`} className="hover:underline">Privacidad</a><a href={`${catalagox}/terminos`} className="hover:underline">Términos</a><a href={`${catalagox}/contacto`} className="hover:underline">Contacto</a><a href={catalagox} className="hover:underline">Crea tu tienda con Catalagox</a></div>
      </footer>
    </div>
  );
}
