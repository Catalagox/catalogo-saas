"use client";
import { useEffect, useState } from "react";
import {
  agrupar,
  rangoValido,
  sumarDias,
  type Analisis,
  type Cobros,
} from "@/lib/metricas-panel";
import { ArrowRight, BarChart3, Globe2, Wallet } from "lucide-react";

const panel =
  "min-w-0 rounded-2xl border border-white/10 bg-[#141917] p-4 sm:p-6";
const nota = "text-sm leading-5 text-zinc-400";
const boton =
  "rounded-full border border-white/15 px-3 py-2 text-sm font-semibold hover:border-emerald-300 aria-pressed:bg-emerald-300 aria-pressed:text-black disabled:opacity-50";
const porcentaje = (n: number, d: number) =>
  d
    ? ((100 * n) / d).toLocaleString("es-AR", { maximumFractionDigits: 1 }) +
      " %"
    : "—";
const fecha = (s: string) => s.slice(5).split("-").reverse().join("/");
const moneda = (n: number) =>
  "USD " +
  (n / 100).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
function pais(c: string) {
  if (c === "?") return "Sin país configurado";
  try {
    return new Intl.DisplayNames(["es"], { type: "region" }).of(c) || c;
  } catch {
    return c;
  }
}
type Rango = { desde: string; hasta: string };
async function consulta<T>(
  rango: Rango,
  tipo: string,
  signal?: AbortSignal,
): Promise<T> {
  const r = await fetch("/api/administracion/analisis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...rango, tipo }),
    cache: "no-store",
    signal,
  });
  if (!r.ok)
    throw Error(
      r.status === 409
        ? "Stripe no tiene una clave de producción disponible."
        : r.status === 413
          ? "Elegí un período más corto. Hay más de 2.000 cargos."
          : r.status === 404
            ? "Revisá tu sesión de administrador."
            : tipo === "cobros"
              ? "No se pudo consultar Stripe. Revisá la conexión y los permisos."
              : "No se pudo cargar el análisis. Revisá que se haya ejecutado 03-analisis.sql.",
    );
  return r.json();
}
function Facturacion({ rango }: { rango: Rango }) {
  const [datos, set] = useState<Cobros | null>(null);
  const [error, E] = useState("");
  const [cargando, C] = useState(false);
  async function cargar() {
    C(true);
    E("");
    set(null);
    try {
      set(await consulta<Cobros>(rango, "cobros"));
    } catch (e) {
      E((e as Error).message);
    } finally {
      C(false);
    }
  }
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Wallet size={18} className="text-emerald-300" />
          Cobros de Stripe
        </h3>
        <button className={boton} disabled={cargando} onClick={cargar}>
          {cargando
            ? "Consultando…"
            : datos
              ? "Actualizar cobros"
              : "Consultar cobros"}
        </button>
      </div>
      <p className={nota + " mt-2"}>
        Cargos en USD del período, de clientes vinculados actualmente a perfiles
        y tiendas. Incluye renovaciones.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-amber-300">
          {error}
        </p>
      )}
      {datos && (
        <>
          <dl className="my-5 grid gap-4 sm:grid-cols-3">
            {[
              [datos.cantidad + " cobros", moneda(datos.bruto)],
              ["Reembolsado hasta hoy", moneda(datos.reintegrado)],
              [
                "Después de reembolsos",
                moneda(datos.bruto - datos.reintegrado),
              ],
            ].map(([t, v]) => (
              <div key={t}>
                <dt className={nota}>{t}</dt>
                <dd className="mt-1 text-xl font-bold text-emerald-300">{v}</dd>
              </div>
            ))}
          </dl>
          <p className={nota}>
            Sin descontar comisiones ni disputas. Cargos con disputa ·{" "}
            {datos.disputados}. Revisá Stripe para conciliar el saldo.
          </p>
        </>
      )}
    </section>
  );
}
function Informe({ d, rango }: { d: Analisis; rango: Rango }) {
  const [tipo, T] = useState(
    d.dias.length > 100 ? "mes" : d.dias.length > 31 ? "semana" : "dia",
  );
  const [seleccion, S] = useState(-1);
  const [todos, M] = useState(false);
  const grupos = agrupar(d.dias, tipo);
  const max = Math.max(1, ...grupos.map((g) => g.altas));
  const actual = grupos[seleccion] || grupos[grupos.length - 1];
  const total = d.etapas.reduce((a, b) => a + b, 0);
  const confirmadas = total - d.etapas[0];
  const sitios = d.dias.reduce((a, b) => a + b.sitios, 0);
  const publicados = d.dias.reduce((a, b) => a + b.publicados, 0);
  const nSitios = d.paises.reduce((a, b) => a + b.sitios, 0);
  const etiqueta = (g: typeof actual) =>
    g.dia === g.fin ? fecha(g.dia) : fecha(g.dia) + " – " + fecha(g.fin);
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Altas", total, "Cuentas del período"],
          [
            "Correo confirmado",
            confirmadas,
            porcentaje(confirmadas, total) + " de las altas",
          ],
          ["Con sitio", sitios, porcentaje(sitios, total) + " de las altas"],
          [
            "Con perfil publicado",
            publicados,
            porcentaje(publicados, total) + " de las altas",
          ],
        ].map(([titulo, n, pie], i) => (
          <div key={titulo} className={panel}>
            <dt className="text-sm text-zinc-300">{titulo}</dt>
            <dd
              className={
                "my-2 text-3xl font-bold tabular-nums " +
                (i === 3 ? "text-emerald-300" : "")
              }
            >
              {n}
            </dd>
            <dd className={nota}>{total ? pie : "Sin altas"}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <BarChart3 className="text-emerald-300" size={20} />
              Evolución de altas
            </h3>
            <div className="flex gap-1">
              {[
                ["dia", "Día"],
                ["semana", "Semana"],
                ["mes", "Mes"],
              ].map(([k, v]) => (
                <button
                  key={k}
                  className={boton}
                  aria-pressed={tipo === k}
                  onClick={() => {
                    T(k);
                    S(-1);
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <p className={nota + " mt-3"}>
            Altas totales ·{" "}
            <span className="text-emerald-300">Con sitio hoy</span>
          </p>
          <div className="mt-3 overflow-x-auto">
            <div
              className="flex h-52 gap-1"
              style={{ minWidth: grupos.length * (tipo === "dia" ? 36 : 78) }}
            >
              {grupos.map((g) => {
                const texto =
                  etiqueta(g) +
                  " · " +
                  g.altas +
                  " altas · " +
                  g.sitios +
                  " con sitio";
                return (
                  <button
                    key={g.dia}
                    className="flex min-w-0 flex-1 flex-col items-center justify-end rounded-lg text-xs hover:bg-white/5 focus-visible:outline-emerald-300 aria-pressed:bg-white/10"
                    title={texto}
                    aria-label={texto}
                    aria-pressed={actual === g}
                    onClick={() => S(grupos.indexOf(g))}
                  >
                    <span>{g.altas}</span>
                    <span
                      className="relative mt-1 w-2/3 max-w-10 overflow-hidden rounded-t bg-zinc-500"
                      style={{ height: (73 * g.altas) / max + "%" }}
                    >
                      <span
                        className="absolute inset-x-0 bottom-0 bg-emerald-400"
                        style={{
                          height: (100 * g.sitios) / (g.altas || 1) + "%",
                        }}
                      />
                    </span>
                    <span className="py-2 text-[10px] text-zinc-300">
                      {etiqueta(g)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <p
            aria-live="polite"
            className="mt-3 rounded-xl bg-black/25 p-3 text-sm"
          >
            <b className="text-emerald-300">{etiqueta(actual)}</b> ·{" "}
            {actual.altas} altas · {actual.confirmadas} confirmadas ·{" "}
            {actual.sitios} con sitio · {actual.publicados} con perfil publicado
          </p>
        </section>
        <section className={panel}>
          <h3 className="text-lg font-bold">¿Hasta dónde llegaron?</h3>
          <p className={nota + " mt-1"}>
            Estado actual de cada cuenta del período.
          </p>
          {[
            "Correo pendiente",
            "Confirmada sin sitio",
            "Solo tienda",
            "Perfil sin publicar",
            "Perfil publicado",
          ].map((k, i) => (
            <div key={k} className="mt-4">
              <div className="flex justify-between gap-2 text-sm">
                <span>{k}</span>
                <span>
                  <b>{d.etapas[i]}</b> · {porcentaje(d.etapas[i], total)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded bg-white/10">
                <div
                  className={
                    i === 4 ? "bg-emerald-400 h-full" : "bg-zinc-400 h-full"
                  }
                  style={{ width: (100 * d.etapas[i]) / (total || 1) + "%" }}
                />
              </div>
            </div>
          ))}
          <p className={nota + " mt-4"}>
            Cada cuenta aparece una vez. Un sitio eliminado puede figurar como
            pendiente.
          </p>
        </section>
      </div>
      <section className={panel}>
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Globe2 size={18} className="text-emerald-300" />
          Países de los sitios
        </h3>
        <p className={nota + " my-2"}>
          País configurado en cada sitio de las cuentas del período. Las cuentas
          sin sitio quedan fuera.
        </p>
        {!nSitios ? (
          <p className={nota}>Sin sitios para estas fechas.</p>
        ) : (
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-right text-sm">
              <thead className="text-zinc-400">
                <tr>
                  <th className="py-2 text-left">País</th>
                  <th>Sitios</th>
                  <th>% del total</th>
                  <th>Perfiles publicados</th>
                </tr>
              </thead>
              <tbody>
                {d.paises.slice(0, todos ? undefined : 5).map((p) => (
                  <tr className="border-t border-white/10" key={p.pais}>
                    <td className="py-3 text-left">{pais(p.pais)}</td>
                    <td>{p.sitios}</td>
                    <td>{porcentaje(p.sitios, nSitios)}</td>
                    <td className="text-emerald-300">{p.publicados}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {d.paises.length > 5 && (
          <button className={boton} onClick={() => M(!todos)}>
            {todos ? "Ver menos" : "Ver todos los países"}
          </button>
        )}
      </section>
      <Facturacion rango={rango} />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={panel}>
          <h3 className="text-lg font-bold">Planes actuales</h3>
          <p className={nota + " mt-1"}>
            Todos los sitios, sin filtro de fechas.
          </p>
          {[
            "Perfiles gratuitos",
            "Plus con Stripe vigente",
            "Solo cortesía vigente",
            "Tiendas activas",
            "Otras tiendas",
          ].map((k, i) => (
            <p
              key={k}
              className="mt-3 flex justify-between gap-2 border-t border-white/10 pt-3 text-sm"
            >
              {k}
              <b>{d.planes[i]}</b>
            </p>
          ))}
        </section>
        <section className={panel}>
          <h3 className="text-lg font-bold">
            Última sección antes de la pausa
          </h3>
          <p className={nota + " my-3"}>
            Todas las cuentas sin perfil publicado que compartieron actividad
            hace entre 2 minutos y 24 horas. Pueden volver a continuar.
          </p>
          {!d.pausas.length && (
            <p className="text-sm">
              Sin pausas compartidas en estas secciones.
            </p>
          )}
          {d.pausas.map((p) => (
            <p
              key={p.seccion}
              className="flex justify-between border-t border-white/10 py-3"
            >
              {p.seccion}
              <b>{p.cantidad}</b>
            </p>
          ))}
          <p className={nota + " mt-3"}>
            Para ver las cuentas, abrí «Proceso en pausa». «En vivo» muestra las
            señales de los últimos dos minutos.
          </p>
        </section>
      </div>
    </>
  );
}
export default function AnalisisPanel({ hoy }: { hoy: string }) {
  const [rango, R] = useState({ desde: sumarDias(hoy, -29), hasta: hoy });
  const [edicion, B] = useState(rango);
  const [d, D] = useState<Analisis | null>(null);
  const [error, E] = useState("");
  useEffect(() => {
    const c = new AbortController();
    consulta<Analisis>(rango, "analisis", c.signal)
      .then((v) => {
        if (!c.signal.aborted) D(v);
      })
      .catch((e) => {
        if (!c.signal.aborted) E(e.message);
      });
    return () => c.abort();
  }, [rango]);
  function aplicar(r: Rango) {
    D(null);
    E("");
    R({ ...r });
    B(r);
  }
  const valido = rangoValido(edicion.desde, edicion.hasta, hoy);
  return (
    <div className="space-y-4">
      <form
        className={panel + " flex flex-wrap items-end gap-3"}
        onSubmit={(e) => {
          e.preventDefault();
          if (valido) aplicar(edicion);
        }}
      >
        <div className="mr-auto">
          <h2 className="mb-2 font-bold">Período de altas y cobros</h2>
          <div className="flex flex-wrap gap-1">
            {[7, 30, 90].map((n) => (
              <button
                type="button"
                key={n}
                className={boton}
                aria-pressed={
                  rango.desde === sumarDias(hoy, 1 - n) && rango.hasta === hoy
                }
                onClick={() =>
                  aplicar({ desde: sumarDias(hoy, 1 - n), hasta: hoy })
                }
              >
                {n} días
              </button>
            ))}
          </div>
        </div>
        {(["desde", "hasta"] as const).map((k) => (
          <label key={k} className="min-w-0 text-xs capitalize text-zinc-300">
            {k}
            <input
              type="date"
              required
              max={hoy}
              value={edicion[k]}
              onChange={(e) => B({ ...edicion, [k]: e.target.value })}
              className="mt-1 block max-w-full rounded-lg border border-white/15 bg-black/30 p-2 text-sm text-white [color-scheme:dark]"
            />
          </label>
        ))}
        <button className={boton} disabled={!valido}>
          Aplicar <ArrowRight size={14} className="inline" />
        </button>
        <p
          className={
            "w-full text-xs " + (valido ? "text-zinc-400" : "text-amber-300")
          }
        >
          {valido
            ? "Mostrando del " +
              rango.desde.split("-").reverse().join("/") +
              " al " +
              rango.hasta.split("-").reverse().join("/") +
              " · Hora de Argentina"
            : "Elegí fechas en orden, hasta hoy y con un máximo de 366 días."}
        </p>
      </form>
      {error ? (
        <p role="alert" className="text-amber-300">
          {error}
        </p>
      ) : d ? (
        <Informe d={d} rango={rango} />
      ) : (
        <p role="status">Consultando el período…</p>
      )}
    </div>
  );
}
