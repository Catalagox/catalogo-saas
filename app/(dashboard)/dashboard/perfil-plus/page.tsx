import { redirect } from "next/navigation";
import { cuentaPerfil } from "@/lib/perfil-plus/servidor";
import Link from "next/link";

export default async function PerfilPlusPage({ searchParams }: {
  searchParams: Promise<{ pago?: string }>;
}) {
  const cuenta = await cuentaPerfil();
  if (!cuenta) redirect("/dashboard");

  const { pago } = await searchParams;
  const { data: datos, error } = cuenta.activo
    ? await cuenta.supabase.rpc("resumen_perfil_plus", { p_catalogo: cuenta.sitio.id })
    : { data: [], error: null };
  const filas: { enlace_id: string; etiqueta: string; total: number }[] = Array.isArray(datos) ? datos : [];
  const visitas = filas?.find((fila) => !fila.enlace_id)?.total ?? 0;
  const enlaces = filas?.filter((fila) => fila.enlace_id) ?? [];

  return (
    <section className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      <header className={cuenta.activo ? "" : "mx-auto max-w-2xl text-center"}>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Perfil Plus</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Personaliza tu plantilla Perfil de enlaces con tu foto o logo, oculta el crédito de Catalagox y consulta las visitas y los clics.</p>
      </header>
      {pago === "confirmando" && !cuenta.activo && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-950">
        Estamos esperando la confirmación de Stripe. Recarga esta página en unos segundos.
      </p>}
      {cuenta.activo && (
        <section id="estadisticas" className="scroll-mt-8 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5">
          <h2 className="text-lg font-bold">Estadísticas · Últimos 30 días</h2>
          {error ? <p role="alert">No pudimos cargar las estadísticas.</p> : <>
            <p className="my-3"><strong>{visitas}</strong> visitas</p>
            <h3 className="font-semibold">Clics por enlace</h3>
            {enlaces.length ? <ul className="mt-2 divide-y divide-[var(--border-card)]">
              {enlaces.map(({ enlace_id, etiqueta, total }) => <li key={enlace_id} className="flex justify-between gap-4 py-2"><span>{etiqueta}</span><strong>{total}</strong></li>)}
            </ul> : <p className="mt-2 text-sm">Todavía no hay clics registrados.</p>}
          </>}
        </section>
      )}
      <div className="text-center"><Link href="/suscripcion/perfil-plus" className="inline-flex rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800">{cuenta.activo ? "Gestionar suscripción" : "Ver planes de Perfil Plus"}</Link></div>
    </section>
  );
}
