"use client";

import { useEffect } from "react";
import useTemporadaNavidena from "./useTemporadaNavidena";

export default function FaviconNavideno() {
  const activa = useTemporadaNavidena();

  useEffect(() => {
    if (!activa) return;

    const iconos = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]'),
    )
      .filter((icono) => ["/favicon.ico", "/favicon-96x96.png"].includes(new URL(icono.href).pathname))
      .map((icono) => ({ icono, original: icono.href }));

    iconos.forEach(({ icono }) => {
      icono.href = icono.getAttribute("type") === "image/png"
        ? "/navidad/favicon-navidad-96x96.png"
        : "/navidad/favicon-navidad.ico";
    });

    return () => {
      iconos.forEach(({ icono, original }) => {
        icono.href = original;
      });
    };
  }, [activa]);

  return null;
}
