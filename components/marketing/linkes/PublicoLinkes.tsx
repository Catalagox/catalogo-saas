export default function PublicoLinkes() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-20">
      <div className="rounded-[2rem] bg-[#d7f2df] p-8 sm:p-12">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Un espacio para lo que haces</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">{[
          ["Creadores de contenido", "Reúne tus videos, redes y proyectos para que tu comunidad siga descubriéndote."],
          ["Profesionales", "Comparte tu portafolio, tus servicios y tus medios de contacto desde un mismo perfil."],
          ["Emprendedores", "Conecta tus redes, tu tienda y WhatsApp para facilitar el siguiente paso de tus clientes."],
        ].map(([titulo, texto]) => (
          <article key={titulo}>
            <h3 className="text-xl font-bold">{titulo}</h3>
            <p className="mt-3 leading-relaxed text-[#395347]">{texto}</p>
          </article>
        ))}
        </div>
      </div>
    </section>
  );
}
