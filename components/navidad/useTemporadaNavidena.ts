"use client";

import { useEffect, useState } from "react";

const INICIO = Date.parse("2026-12-01T00:00:00-03:00");
const FIN = Date.parse("2027-01-07T00:00:00-03:00");

export default function useTemporadaNavidena() {
  const [activa, setActiva] = useState(false);

  useEffect(() => {
    let temporizador: number;

    function actualizar() {
      const ahora = Date.now();
      setActiva(ahora >= INICIO && ahora < FIN);

      if (ahora < FIN) {
        const proximoCambio = ahora < INICIO ? INICIO : FIN;
        temporizador = window.setTimeout(actualizar, Math.min(proximoCambio - ahora, 86_400_000));
      }
    }

    actualizar();
    return () => window.clearTimeout(temporizador);
  }, []);

  return activa;
}
