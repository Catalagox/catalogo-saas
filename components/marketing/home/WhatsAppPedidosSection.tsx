const WHATSAPP_BENEFITS = [
  "Personaliza el nombre, la descripción y los colores",
  "Reúne tus redes y datos de contacto",
  "Agrega un enlace directo a WhatsApp",
  "Comparte tu página desde tus redes sociales",
];

export default function WhatsAppPedidosSection() {
  return (
    <section
      className="
        relative
        w-full
        overflow-hidden
        border-t
        border-gray-100
        bg-[var(--marketing-bg-white)]
        py-20

        sm:py-28
        lg:py-32
      "
    >
      <div
        className="
          mx-auto
          grid
          max-w-6xl
          grid-cols-1
          items-center
          gap-14
          px-4

          sm:px-6

          md:grid-cols-2

          lg:gap-24
        "
      >
        {/* =====================================================
            COLUMNA IZQUIERDA
        ====================================================== */}
        <div
          className="
            order-2
            text-center

            md:order-1
            md:text-left
          "
        >
          <h3
            className="
              mb-6
              text-3xl
              font-black
              leading-[1.12]
              tracking-tight
              text-[var(--marketing-text-dark)]

              sm:text-4xl
              lg:text-5xl
            "
          >
            Presenta tus servicios
            <br />

            <span className="text-[var(--marketing-primary)]">
              en tu página web.
            </span>
          </h3>

          <p
            className="
              mx-auto
              mb-8
              max-w-lg
              text-base
              leading-relaxed
              text-[#64748b]

              sm:text-lg

              md:mx-0
            "
          >
            Explica qué haces, a quién ayudas y cómo solicitar una cotización. Centraliza la información que tus clientes necesitan antes de contactarte.
          </p>

          {/* MENSAJE DESTACADO */}
          <div
            className="
              mx-auto
              max-w-lg
              rounded-2xl
              border
              border-gray-200
              bg-[var(--marketing-bg-white)]
              p-5
              text-left

              sm:p-6

              md:mx-0
            "
          >
            <p
              className="
                text-sm
                leading-relaxed
                text-[#475569]

                sm:text-base
              "
            >
              <span className="font-bold text-[var(--marketing-primary)]">
                Una página para compartir.
              </span>{" "}
              Envía un solo enlace con la información que tus clientes necesitan.
            </p>
          </div>
        </div>

        {/* =====================================================
            COLUMNA DERECHA
        ====================================================== */}
        <div
          className="
            order-1
            text-center

            md:order-2
            md:text-left
          "
        >
          <h2
            className="
              mb-6
              text-3xl
              font-black
              leading-[1.08]
              tracking-tight
              text-[var(--marketing-text-dark)]

              sm:text-4xl
              lg:text-5xl
            "
          >
            Crea tu perfil
            <br />
            <span className="text-[var(--marketing-primary)]">de enlaces</span>
          </h2>

          <p
            className="
              mx-auto
              mb-8
              max-w-lg
              text-base
              leading-relaxed
              text-[#64748b]

              sm:text-lg

              md:mx-0
            "
          >
            Comparte tus redes, tu WhatsApp y otros enlaces desde una sola página que puedes poner en tu biografía.
          </p>

          {/* LISTA DE BENEFICIOS */}
          <ul
            className="
              mx-auto
              mb-8
              max-w-lg
              space-y-4
              text-left

              md:mx-0
            "
          >
            {WHATSAPP_BENEFITS.map((item) => (
              <li
                key={item}
                className="
                  flex
                  items-start
                  gap-3
                  text-[var(--marketing-text-dark)]
                "
              >
                <span
                  aria-hidden="true"
                  className="
                    mt-0.5
                    flex
                    h-7
                    w-7
                    shrink-0
                    items-center
                    justify-center
                    rounded-full
                    bg-[var(--marketing-primary)]
                    text-[var(--marketing-text-dark)]
                  "
                >
                  ✓
                </span>

                <span
                  className="
                    text-sm
                    font-medium
                    leading-relaxed

                    sm:text-base
                  "
                >
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}