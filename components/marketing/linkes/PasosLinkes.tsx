export default function PasosLinkes() {
  return (
    <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-20">
      <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">De tus ideas a tu bio, en tres pasos</h2>
      <ol className="mt-10 grid gap-8 md:grid-cols-3">{[
        ["Crea tu cuenta", "Regístrate y elige una plantilla de perfil para empezar."],
        ["Hazlo tuyo", "Completa tu nombre y descripción. Agrega y organiza tus enlaces."],
        ["Publica y comparte", "Copia la dirección de tu perfil y colócala en tus redes sociales."],
      ].map(([titulo, texto], i) => (
        <li key={titulo}>
          <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#d7f2df] font-bold">
            {i + 1}
          </span>
          <h3 className="text-xl font-bold">{titulo}</h3>
          <p className="mt-3 leading-relaxed text-[#395347]">{texto}</p>
        </li>
      ))}
      </ol>
    </section>
  );
}
