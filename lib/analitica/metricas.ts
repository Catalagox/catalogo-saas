export type Metrica = "visitas" | "clics" | "productos" | "categorias" | "qr" | "pedidos" | "pagados";
export const METRICAS: Metrica[] = ["visitas", "clics", "productos", "categorias", "qr", "pedidos", "pagados"];
export type Totales = Record<Metrica, number>;
export type Dia = Totales & { fecha: string };
export type Evento = {
  fecha: string; tipo: Metrica; cantidad: number;
  entidad?: string | null; nombre?: string | null; historico?: boolean;
};
export type Pedido = { created_at: string; estado_pedido: string; estado_pago: string; moneda: string; total: number | string };
export type Ranking = { id: string; tipo: Metrica; nombre: string; total: number };
export type Informe = {
  actual: Dia[]; anterior: Dia[]; totales: Totales; comparacion: Totales;
  enlacesActivos: number; enlacesAnteriores: number;
  ranking: Ranking[]; historico: number; sinDetalle: number;
  cancelados: number; importes: { moneda: string; total: number }[];
};
export type Tipo = "tienda" | "pagina_web";
export type DatosAnalitica = {
  estado: "listo"; nombre: string; tipo: Tipo; acceso: string; informe: Informe;
} | { estado: "bloqueado"; nombre: string; tipo: Tipo };

export const sumarDias = (fecha: string, n: number) =>
  new Date(Date.parse(fecha + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
export function rango(dias: number, ahora = new Date()) {
  if (![7, 30, 90].includes(dias)) throw new Error("Período inválido");
  const hasta = ahora.toISOString().slice(0, 10);
  const desde = sumarDias(hasta, 1 - dias);
  return { desde, hasta, anterior: sumarDias(desde, -dias), finExclusivo: sumarDias(hasta, 1) };
}
const cero = (): Totales => ({ visitas: 0, clics: 0, productos: 0, categorias: 0, qr: 0, pedidos: 0, pagados: 0 });
const cantidadValida = (n: number) => Number.isFinite(n) && n > 0 ? n : 0;
export function fechaUTC(instante: string) {
  const ms = Date.parse(instante);
  return Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : "";
}

export function resumir(eventos: Evento[], pedidos: Pedido[], dias: number, ahora = new Date()): Informe {
  const { anterior: inicio, desde } = rango(dias, ahora);
  const serie: Dia[] = Array.from({ length: dias * 2 }, (_, i) => ({ fecha: sumarDias(inicio, i), ...cero() }));
  const mapa = new Map(serie.map(d => [d.fecha, d]));
  const ranking = new Map<string, Ranking & { fecha: string }>();
  const enlaces = [new Set<string>(), new Set<string>()];
  let historico = 0, sinDetalle = 0, cancelados = 0;
  const importes = new Map<string, number>();
  for (const e of eventos) {
    const dia = mapa.get(e.fecha);
    const n = cantidadValida(e.cantidad);
    if (!dia || !n || !METRICAS.includes(e.tipo)) continue;
    dia[e.tipo] += n;
    const actual = e.fecha >= desde;
    if (e.tipo === "clics" && e.entidad) enlaces[actual ? 1 : 0].add(e.entidad);
    if (!actual) continue;
    if (e.historico) historico += n;
    if ((e.tipo === "productos" || e.tipo === "categorias") && !e.entidad) sinDetalle += n;
    if (!e.entidad || !["clics","productos","categorias"].includes(e.tipo)) continue;
    const clave = e.tipo + ":" + e.entidad;
    const anterior = ranking.get(clave);
    const masReciente = !anterior || anterior.fecha <= e.fecha;
    ranking.set(clave, { id: e.entidad, tipo: e.tipo, nombre: masReciente ? e.nombre || "Sin nombre" : anterior?.nombre || "Sin nombre",
      fecha: masReciente ? e.fecha : anterior?.fecha || e.fecha, total: (anterior?.total ?? 0) + n });
  }
  for (const p of pedidos) {
    const fecha = fechaUTC(p.created_at);
    const dia = mapa.get(fecha);
    if (!dia) continue;
    dia.pedidos++;
    const pagado = p.estado_pago === "pagado" && p.estado_pedido !== "cancelado";
    if (pagado) dia.pagados++;
    if (fecha < desde) continue;
    if (p.estado_pedido === "cancelado") cancelados++;
    if (pagado && /^[A-Z]{3}$/.test(p.moneda)) {
      const total = cantidadValida(Number(p.total));
      importes.set(p.moneda, (importes.get(p.moneda) ?? 0) + total);
    }
  }
  const anterior = serie.slice(0, dias);
  const actual = serie.slice(dias);
  const sumar = (filas: Dia[]) => filas.reduce((t, d) => {
    for (const k of METRICAS) t[k] += d[k];
    return t;
  }, cero());
  const porTipo = new Map<Metrica,number>();
  const primeros = [...ranking.values()].sort((a,b) => b.total-a.total || a.id.localeCompare(b.id)).filter(r => {
    const n = porTipo.get(r.tipo) ?? 0; porTipo.set(r.tipo,n+1); return n<30;
  }).map(({fecha: _fecha, ...r}) => r);
  return { actual, anterior, totales: sumar(actual), comparacion: sumar(anterior),
    enlacesActivos: enlaces[1].size, enlacesAnteriores: enlaces[0].size, historico, sinDetalle, cancelados,
    ranking: primeros,
    importes: Array.from(importes, ([moneda,total]) => ({moneda,total})) };
}
export const variacion = (actual: number, anterior: number) =>
  anterior > 0 ? (actual-anterior)/anterior*100 : actual === 0 ? 0 : null;
export const clicsPor100 = (clics: number, visitas: number) => visitas > 0 ? clics/visitas*100 : null;

// CSV de valores controlados. Todas las celdas se escapan, incluidas fórmulas.
export function celdaCSV(valor: string | number) {
  const texto = String(valor);
  const seguro = typeof valor === "string" && /^[\s]*[=+\-@\t\r]/.test(texto) ? "'" + texto : texto;
  return '"' + seguro.replace(/"/g, '""') + '"';
}
export function csvDiario(informe: Informe, tipo: Tipo) {
  const columnas: Metrica[] = tipo === "tienda" ? ["visitas","productos","categorias","qr","pedidos","pagados"] : ["visitas","clics"];
  const nombres: Record<Metrica,string> = {visitas:"Visitas",clics:"Clics",productos:"Vistas de productos",categorias:"Vistas de categorías",qr:"Llegadas por QR",pedidos:"Pedidos creados",pagados:"Pedidos marcados pagados"};
  const filas = [["Fecha UTC", ...columnas.map(k => nombres[k])], ...informe.actual.map(d => [d.fecha, ...columnas.map(k => d[k])])];
  return "\uFEFF" + filas.map(f => f.map(celdaCSV).join(";")).join("\r\n");
}
