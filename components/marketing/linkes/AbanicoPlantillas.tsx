import Image from "next/image";
import styles from "../InicioLinkes.module.css";

export default function AbanicoPlantillas({ prioritario = false }: { prioritario?: boolean }) {
  return (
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
            fetchPriority={prioritario ? "high" : "auto"}
            className={styles.miniatura}
          />
        </div>
      </figure>
  );
}
