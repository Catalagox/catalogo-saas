"use client";

import { Check, RotateCcw } from "lucide-react";
import FondoPlus from "@/components/public/FondoPlus";
import { coloresIniciales, fondosPlus, type DisenoPerfil, type FondoAnimado } from "@/lib/sitios/bloques";
import css from "./GaleriaFondos.module.css";

type Opcion = FondoAnimado | "simple";
const opciones: Opcion[] = ["simple", ...Object.keys(fondosPlus) as FondoAnimado[]];

export default function GaleriaFondos({ diseno, bienvenida, cambiar }: {
  diseno: DisenoPerfil;
  bienvenida: boolean;
  cambiar: (cambio: Partial<DisenoPerfil>) => void;
}) {
  const actual = diseno.animacion ?? "simple";
  const fondo = bienvenida ? diseno.fondo : diseno.fondoMain ?? diseno.fondo;
  const base = bienvenida ? "#071f24" : "#052e26";
  const color = (id: Opcion) => id === actual ? fondo :
    diseno.coloresFondos?.[id] ?? (id === "simple" ? undefined : coloresIniciales[id]);

  function aplicar(id: Opcion, valor: string | undefined) {
    const coloresFondos = { ...diseno.coloresFondos, [actual]: fondo, [id]: valor };
    cambiar({
      animacion: id === "simple" ? undefined : id, coloresFondos, fondo: valor,
      ...(!bienvenida && { fondoMain: undefined }),
    });
  }

  return (
    <div className={css.galeria}>
      <div className={css.opciones} role="group" aria-label="Elegir fondo">
        {opciones.map(id => {
          const elegido = id === actual;
          const nombre = id === "simple" ? "Sin animación" : fondosPlus[id];
          return (
            <button key={id} type="button" aria-pressed={elegido} aria-label={nombre}
              className={css.opcion} onClick={() => { if (!elegido) aplicar(id, color(id)); }}>
              <span className={css.muestra} aria-hidden="true"
                style={{background:color(id) ?? (bienvenida ? base : "linear-gradient(#022c22,#064e3b,#020617)")}}>
                {id !== "simple" && <span className={css.escala}><FondoPlus efecto={id} /></span>}
                <span className={css.ejemplo}><i /><b /><b /><b /></span>
                {elegido && <span className={css.marca}><Check size={14} strokeWidth={3} /></span>}
              </span>
              <span className={css.nombre}>{id === "navidad" ? "Navidad" : nombre}</span>
            </button>
          );
        })}
      </div>
      <div className={css.ajustes}>
        <label>
          <input type="color" value={fondo ?? base} onChange={e => aplicar(actual,e.target.value)} />
          {bienvenida ? "Color del encabezado" : "Color del fondo"}
        </label>
        <button type="button" onClick={() => aplicar(actual,actual === "simple" ? undefined : coloresIniciales[actual])}>
          <RotateCcw size={14} aria-hidden="true" /> Color original
        </button>
      </div>
    </div>
  );
}
