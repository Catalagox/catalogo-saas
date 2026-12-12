"use client";

import { Navidad } from "../public/FondoPlus";
import Image from "next/image";
import type { CSSProperties } from "react";
import useTemporadaNavidena from "./useTemporadaNavidena";
import styles from "./SantaVolando.module.css";

const COLORES = ["#ffc857", "#ff5e68", "#42cf93", "#fff2c6"];

const confeti = Array.from({ length: 24 }, (_, indice) => ({
  id: indice,
  estilo: {
    "--posicion": `${((indice * 37) % 97) + 1}%`,
    "--demora": `${((indice * 13) % 12) / 10}s`,
    "--deriva": `${(indice % 2 === 0 ? 1 : -1) * (22 + (indice % 5) * 10)}px`,
    "--color": COLORES[indice % COLORES.length],
  } as CSSProperties,
}));

export default function SantaVolando({ decoracion }: { decoracion?: "panel" | "portada" }) {
  const activa = useTemporadaNavidena();
  if (!activa) return null;

  return (
    <div aria-hidden="true" className={styles.cielo}>
      {decoracion ? <Navidad luces={decoracion === "panel"} sobreClaro /> : confeti.map(({ id, estilo }) => (
        <span key={id} className={styles.confeti} style={estilo} />
      ))}
      <div className={styles.trayectoria}>
        <Image
          src="/navidad/santa-trineo.webp"
          alt=""
          width={520}
          height={260}
          unoptimized
          className={styles.trineo}
        />
      </div>
    </div>
  );
}
