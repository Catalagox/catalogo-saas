import { ArrowRight, Check } from "lucide-react";

const ideas = [
  {
    titulo: "Muestra lo que haces",
    texto: "Pon a mano tu portafolio, tus servicios o tu contenido más reciente.",
  },
  {
    titulo: "Deja una forma de contactarte",
    texto: "Agrega un acceso directo a WhatsApp o a la página donde recibes consultas.",
  },
  {
    titulo: "Comparte una sola dirección",
    texto: "Ponla en tu bio, en la firma de tu correo o en un mensaje.",
  },
];

export default function RegistroLinkes({ registro }: { registro: string }) {
  return (
    <section aria-labelledby="titulo-registro-linkes" className="bg-[#18392a] text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
        <div>
          <h2 id="titulo-registro-linkes" className="max-w-lg text-3xl font-extrabold tracking-tight sm:text-4xl">
            Todo lo que compartes empieza aquí
          </h2>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-[#d7f2df] sm:text-lg">
            Crea un perfil con los enlaces que más te importan. Puedes empezar con tus redes y agregar tu tienda, tus proyectos o nuevas formas de contacto a medida que lo necesites.
          </p>
          <a
            href={registro}
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#b0f299] px-7 py-4 font-bold text-[#14251c] hover:bg-[#cbfac0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b0f299]"
          >
            Empieza gratis <ArrowRight size={19} aria-hidden="true" />
          </a>
        </div>

        <ul className="divide-y divide-[#81ac91]/30 rounded-lg border border-[#81ac91]/30 bg-white/5 px-5 sm:px-6">
          {ideas.map(({ titulo, texto }) => (
            <li key={titulo} className="flex items-start gap-3 py-5">
              <Check size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-[#b0f299]" />
              <div>
                <h3 className="font-bold">{titulo}</h3>
                <p className="mt-1 text-sm leading-relaxed text-[#d7f2df] sm:text-base">{texto}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
