
"use client";

import Link from "next/link";
import AbanicoPlantillas from "../linkes/AbanicoPlantillas";
import { motion } from "framer-motion";
import {
  FaEye,
  FaCheckCircle,
  FaExternalLinkAlt,
} from "react-icons/fa";

const GALERIA_URL = "/crear-pagina-web/plantillas";


const TUTORIALES = [
  "Crea tu cuenta y elige una plantilla",
  "Escribe tu presentación",
  "Personaliza el diseño de tu página",
  "Publica y comparte tu enlace",
];

export default function SeccionTutoriales() {
  return (
    <section className="relative w-full overflow-hidden bg-[var(--marketing-bg-white)] px-5 py-20 sm:px-8 sm:py-24 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">

          {/* CONTENIDO DE TEXTO */}
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="flex flex-col items-start"
          >
            {/* TÍTULO */}
            <h2 className="
              max-w-xl
              text-3xl
              font-black
              leading-tight
              tracking-tight
              text-[var(--marketing-text-dark)]
              sm:text-4xl
              lg:text-5xl
            ">
              Aprende a crear tu página web
              <span className="block text-[var(--marketing-primary)]">
                paso a paso.
              </span>
            </h2>

            {/* DESCRIPCIÓN */}
            <p className="
              mt-6
              max-w-xl
              text-base
              leading-relaxed
              text-gray-700
              sm:text-lg
            ">
              Explora las plantillas de Linkes.bio, elige una para tu página y personalízala antes de publicarla.
            </p>

            {/* LISTA DE TUTORIALES */}
            <ul className="mt-8 space-y-4">
              {TUTORIALES.map((tutorial) => (
                <li
                  key={tutorial}
                  className="flex items-center gap-3 text-sm font-semibold text-[var(--marketing-text-dark)] sm:text-base"
                >
                  <FaCheckCircle
                    className="shrink-0 text-[var(--marketing-primary)]"
                  />
                  {tutorial}
                </li>
              ))}
            </ul>

            {/* ENLACE A LA GALERÍA */}
            <Link
              href={GALERIA_URL}
              className="
                group
                mt-9
                flex
                w-full
                items-center
                justify-center
                gap-3
                rounded-xl
                bg-emerald-700
                px-5
                py-4
                text-sm
                font-extrabold
                text-white
                shadow-lg
                shadow-emerald-500/15
                transition-all
                duration-300
                hover:-translate-y-1
                hover:bg-emerald-800
                hover:shadow-xl
                active:scale-[0.98]
                sm:w-fit
                sm:px-7
                sm:text-base
              "
            >
              <FaEye className="shrink-0 text-xl" />
              Explorar plantillas
              <FaExternalLinkAlt className="shrink-0 text-xs transition-transform duration-300 group-hover:translate-x-1" />
            </Link>

          </motion.div>

          <Link href={`${GALERIA_URL}?demo=perfil-enlaces`} aria-label="Ver demo del perfil de enlaces"
            className="block w-full min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700">
            <AbanicoPlantillas />
          </Link>


        </div>
      </div>
    </section>
  );
}
