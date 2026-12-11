import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import styles from "../InicioLinkes.module.css";

export default function PortadaLinkes({ registro }: { registro: string }) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-8 px-6 pb-16 pt-10 sm:gap-12 lg:grid-cols-[1.15fr_1fr] lg:py-20">
      <div>
        <h1 className="max-w-[12ch] text-[clamp(2.4rem,7vw,4.5rem)] font-extrabold leading-[1.02] tracking-tight">Todos tus enlaces en un solo lugar</h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-[#395347]">Reúne Instagram, TikTok, WhatsApp y lo que quieras compartir en un perfil. Pon un solo enlace en tu bio y abre la puerta a todo lo que haces.</p>
        <a href={registro} className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-[#18392a] px-7 py-4 font-bold text-white transition hover:bg-[#28563f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#18392a]">Crea tu perfil gratis <ArrowRight size={19} aria-hidden="true" /></a>
        <p className="mt-4 flex items-center gap-2 text-sm text-[#395347]"><Check size={16} aria-hidden="true" />Sin necesidad de programar</p>
      </div>
      <figure className={styles.abanico}>
        <div className={`${styles.carta} ${styles.izquierda}`}>
          <Image
            src="/plantillas/linkes-bienvenida-movil.webp"
            alt="Plantilla Página de bienvenida"
            fill
            unoptimized
            className={styles.miniatura}
          />
        </div>
        <div className={`${styles.carta} ${styles.derecha}`}>
          <Image
            src="/plantillas/moderna-movil.webp"
            alt="Plantilla Tienda moderna"
            fill
            unoptimized
            className={styles.miniatura}
          />
        </div>
        <div className={`${styles.carta} ${styles.centro}`}>
          <Image
            src="/plantillas/linkes-perfil-movil.webp"
            alt="Plantilla Perfil de enlaces"
            fill
            unoptimized
            fetchPriority="high"
            className={styles.miniatura}
          />
        </div>
      </figure>
    </section>
  );
}
