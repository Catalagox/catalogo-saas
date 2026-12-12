import type { FondoAnimado } from "@/lib/sitios/bloques";
import css from "./FondoPlus.module.css";

export default function FondoPlus({ efecto }: { efecto?: FondoAnimado }) {
  if (!efecto) return null;
  return <div aria-hidden="true" className={css.capa} data-fondo={efecto}>
    <div className={css[efecto]} />
  </div>;
}
