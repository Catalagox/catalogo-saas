import { Link2, Palette, Smartphone, Share2 } from "lucide-react";

const ventajas = [
  {
    icono: Link2,
    titulo: "Un enlace para todo",
    texto: "Tus redes, WhatsApp, videos y página web juntos. Facilita que encuentren lo que quieren ver.",
    superficie: "bg-[#e7f5e9] border-[#cde8d2]",
    acento: "bg-[#c7eace] text-[#165d39]",
  },
  {
    icono: Palette,
    titulo: "Un perfil con tu estilo",
    texto: "Elige una plantilla y presenta tus enlaces con tu nombre, tu descripción y tu identidad.",
    superficie: "bg-[#eef2fc] border-[#dce4f7]",
    acento: "bg-[#dce5fc] text-[#3a4c87]",
  },
  {
    icono: Smartphone,
    titulo: "Pensado para el celular",
    texto: "Una presentación clara para quienes llegan desde Instagram, TikTok o un mensaje.",
    superficie: "bg-[#e6f5f2] border-[#cde9e2]",
    acento: "bg-[#c9ebe2] text-[#175a4c]",
  },
  {
    icono: Share2,
    titulo: "Compártelo donde quieras",
    texto: "Pon tu dirección en la bio, en tus publicaciones o envíala directamente a tus contactos.",
    superficie: "bg-[#fbf2df] border-[#efe2c5]",
    acento: "bg-[#f5e4ba] text-[#785419]",
  },
];

export default function VentajasLinkes() {
  return (
    <section aria-labelledby="beneficios" className="border-y border-[#dbe8de] bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 id="beneficios" className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">Más fácil encontrarte. Más fácil conectar.</h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-[#395347]">Dale a tus visitantes un punto de partida para descubrir tus contenidos, conocer tu trabajo y ponerse en contacto contigo.</p>
        <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ventajas.map(({ icono: Icono, titulo, texto, superficie, acento }) => (
            <article key={titulo} className={`rounded-lg border p-5 sm:p-6 ${superficie}`}>
              <span className={`mb-4 inline-grid size-11 place-items-center rounded-md ${acento}`}>
                <Icono size={23} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold">{titulo}</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#395347]">{texto}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
