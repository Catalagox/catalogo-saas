import { ChevronDown } from "lucide-react";

const preguntasIniciales = [
  { pregunta: "¿Qué es un link en bio?", respuesta: "Es una dirección que colocas en tu perfil de una red social. Con Linkes, esa dirección lleva a una página donde reúnes todos los enlaces que quieres compartir." },
  { pregunta: "¿Puedo empezar gratis?", respuesta: "Sí. Puedes crear tu perfil con la plantilla gratuita. Si después necesitas funciones adicionales, podrás revisar las opciones disponibles en tu panel." },
  { pregunta: "¿Necesito saber programar?", respuesta: "No. Elige una plantilla, completa tu información y agrega tus enlaces desde el editor." },
  { pregunta: "¿Qué enlaces puedo agregar?", respuesta: "Puedes compartir tus redes sociales, tu WhatsApp, videos, una página web y otras direcciones que quieras mostrar a tus visitantes." },
  { pregunta: "¿Puedo cambiar los enlaces después?", respuesta: "Sí. Puedes volver al editor para actualizar tu información y publicar los cambios sin tener que compartir una dirección nueva." },
];

const preguntasAdicionales = [
  { pregunta: "¿Qué dirección tendrá mi perfil?", respuesta: "Al crear tu perfil puedes elegir un nombre y una dirección como tu-nombre.linkes.bio o linkes.bio/tu-nombre, según la disponibilidad." },
  { pregunta: "¿Puedo personalizar el aspecto de mi perfil?", respuesta: "Sí. Desde el editor puedes ajustar los colores del perfil y editar el nombre, la descripción y el texto de tus botones." },
  { pregunta: "¿Puedo editar mi perfil desde el celular?", respuesta: "Sí. Puedes entrar a tu panel desde el navegador del celular y actualizar tu perfil desde allí." },
  { pregunta: "¿Puedo usar mi perfil si ya tengo una tienda online?", respuesta: "Sí. Agrega el enlace de tu tienda para que tus visitantes puedan acceder a ella junto con tus redes y datos de contacto." },
  { pregunta: "¿Mis visitantes necesitan una cuenta para abrir mi perfil?", respuesta: "Tu perfil publicado es público. Cualquier persona con el enlace puede abrirlo desde su navegador." },
];

export default function PreguntasLinkes() {
  return (
    <section
      id="preguntas"
      aria-labelledby="titulo-preguntas"
      className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-16 sm:pb-20"
    >
      <h2 id="titulo-preguntas" className="mb-6 text-3xl font-extrabold tracking-tight sm:mb-8 sm:text-4xl">
        ¿Tienes preguntas?
      </h2>
      <div className="grid gap-x-12 md:grid-cols-2">
        {[preguntasIniciales, preguntasAdicionales].map((columna) => (
          <div key={columna[0].pregunta} className="min-w-0">
            {columna.map(({ pregunta, respuesta }) => (
              <details key={pregunta} className="group border-b border-[#cbded0]">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#18392a] sm:text-lg [&::-webkit-details-marker]:hidden">
                  {pregunta}
                  <ChevronDown size={20} aria-hidden="true" className="shrink-0 text-[#347454] group-open:rotate-180" />
                </summary>
                <p className="pb-5 pr-6 leading-relaxed text-[#395347]">{respuesta}</p>
              </details>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
