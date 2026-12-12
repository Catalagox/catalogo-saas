import { useId } from "react";
import type { FondoAnimado } from "@/lib/sitios/bloques";
import css from "./FondoPlus.module.css";

export default function FondoPlus({ efecto }: { efecto?: FondoAnimado }) {
  if (!efecto) return null;
  return <div aria-hidden="true" className={css.capa} data-fondo={efecto}>
    {efecto === "navidad" ? <Navidad /> : <div className={css[efecto]} />}
  </div>;
}

const luces = ["#ff5858", "#ffdb73", "#38e999", "#80d9ff", "#ffdb73", "#ff5858", "#38e999"];
const copos = [[34, 51, 7], [159, 214, 10], [286, 107, 5], [74, 319, 5], [356, 290, 8]];

export function Navidad({ nieve = true, luces: conLuces = true, sobreClaro = false }: {
  nieve?: boolean;
  luces?: boolean;
  sobreClaro?: boolean;
} = {}) {
  // Cada vista del editor y de la galería necesita sus propios identificadores SVG.
  const id = "invierno" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <>
      {nieve && <div className={css.capa} style={{ inset: 0, zIndex: 0, opacity: sobreClaro ? .68 : 1 }}>
      <div className={css.nevada} style={sobreClaro ? { filter: "drop-shadow(0 1px 1px #36679399)" } : undefined} />
      <svg className={css.copos} width="100%" height="100%" focusable="false">
        <defs>
          <pattern id={id} width="410" height="360" patternUnits="userSpaceOnUse">
            {copos.map(([x,y,r]) => (
              <g key={x} transform={`translate(${x} ${y}) scale(${r/10}) rotate(${x})`}
                fill="none" stroke={sobreClaro ? "#c1e0f5" : "white"} strokeLinecap="round" strokeWidth="1.45">
                {[0,60,120,180,240,300].map(a =>
                  <path key={a} transform={`rotate(${a})`} d="M0 0V-10 M-3 -8L0 -5L3 -8" />
                )}
              </g>
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      </div>}
      {conLuces && <svg className={css.guia} width="100%" height="48" focusable="false">
        <defs>
          <radialGradient id={id+"halo"}>
            <stop stopColor="white" stopOpacity=".55" />
            <stop offset="1" stopColor="#ffdc82" stopOpacity="0" />
          </radialGradient>
          <pattern id={id+"cable"} width="280" height="48" patternUnits="userSpaceOnUse">
            <path d="M0 0 Q140 34 280 0" fill="none" stroke="#133629" strokeWidth="2" />
            {luces.map((color,i) => {
              const t = (i + .5) / luces.length;
              return <g key={color+i} transform={`translate(${t*280} ${68*t*(1-t)}) rotate(${(i%3-1)*12})`}>
                <path d="M0 0V6" stroke="#143829" strokeWidth="4" />
                <g className={css.bombilla} style={{animationDelay: -i*1.3+"s"}}>
                  <circle cy="10" r="17" fill={`url(#${id}halo)`} />
                  <ellipse cy="10" rx="4.2" ry="6" fill={color} />
                  <ellipse cx="-1" cy="8" rx="1.2" ry="2" fill="white" opacity=".8" />
                </g>
              </g>;
            })}
          </pattern>
        </defs>
        <rect width="100%" height="48" fill={`url(#${id}cable)`} />
      </svg>}
    </>
  );
}
