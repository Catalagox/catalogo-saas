export type Dia = {
  dia: string;
  altas: number;
  confirmadas: number;
  sitios: number;
  publicados: number;
};
export type Analisis = {
  dias: Dia[];
  paises: { pais: string; sitios: number; publicados: number }[];
  etapas: number[];
  planes: number[];
  pausas: { seccion: string; cantidad: number }[];
};
export type Cobros = {
  bruto: number;
  reintegrado: number;
  cantidad: number;
  disputados: number;
};
export const hoyAR = (ahora = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(ahora);
export const sumarDias = (fecha: string, n: number) =>
  new Date(Date.parse(fecha) + 86400000 * n).toISOString().slice(0, 10);
export function rangoValido(a: string, b: string, hoy: string) {
  const valido = (s: string) =>
    typeof s === "string" &&
    /^20\d\d-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    sumarDias(s, 0) === s;
  return valido(a) && valido(b) && a <= b && b <= hoy && b <= sumarDias(a, 365);
}
export function agrupar(dias: Dia[], tipo: string) {
  const grupos = new Map<string, Dia & { fin: string }>();
  for (const d of dias) {
    const clave =
      tipo === "mes"
        ? d.dia.slice(0, 7)
        : tipo === "semana"
          ? sumarDias(d.dia, -((new Date(d.dia).getUTCDay() + 6) % 7))
          : d.dia;
    const g = grupos.get(clave);
    if (!g) grupos.set(clave, { ...d, fin: d.dia });
    else {
      g.fin = d.dia;
      g.altas += d.altas;
      g.confirmadas += d.confirmadas;
      g.sitios += d.sitios;
      g.publicados += d.publicados;
    }
  }
  return [...grupos.values()];
}
