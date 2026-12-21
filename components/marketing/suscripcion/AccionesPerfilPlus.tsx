"use client";
import { iniciarCheckout } from "@/components/analitica/Medicion";

import { accesoLinkes, type PeriodoPlus } from "@/lib/sitios/acceso-linkes";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, X, LockKeyhole, BadgeCheck, Crown, Link2, CalendarDays } from "lucide-react";
import styles from "./PlanesPerfil.module.css";

export default function AccionesPerfilPlus({ activo, tieneCliente, publico = false, venceEl, ahora }: { venceEl?: string; ahora?: number; publico?: boolean; activo: boolean; tieneCliente: boolean }) {
  const router = useRouter();
  const [fecha, setFecha] = useState("");
  useEffect(() => {
    if (!activo || !venceEl || !ahora) return;
    const fin = Date.parse(venceEl);
    if (!Number.isFinite(fin)) return;
    setFecha(new Date(fin).toLocaleString("es", {dateStyle: "long", timeStyle: "short"}));
    // Reconsultar al servidor antes de ofrecer una compra, por si hubo renovación.
    const timer = window.setTimeout(() => router.refresh(),
      Math.min(86400000, Math.max(1000, fin - ahora + 500)));
    const revisar = () => { if (!document.hidden) router.refresh(); };
    document.addEventListener("visibilitychange", revisar);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", revisar);
    };
  }, [activo, venceEl, ahora, router]);
  const [cargando, setCargando] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");

  async function continuar(periodo: PeriodoPlus | "portal") {
    if (cargando || (activo && periodo !== "portal")) return;
    if (publico && periodo !== "portal") {
      window.location.assign(accesoLinkes(true, periodo));
      return;
    }
    setCargando(periodo);
    setAviso("");
    try {
      const respuesta = await fetch("/api/perfil-plus/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodo }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok || !datos.url) throw new Error(datos.error ?? "No pudimos abrir Stripe.");
      iniciarCheckout(datos.medicion);
      window.location.assign(datos.url);
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "No pudimos abrir Stripe.");
      setCargando(null);
    }
  }

  const planes = [
    { id: "gratis" as const, nombre: "Perfil gratis", precio: "0", nota: "Sin tarjeta", icono: Link2 },
    { id: "mensual" as const, nombre: "Plus mensual", precio: "2", nota: "Pago mes a mes", icono: Crown },
    { id: "anual" as const, nombre: "Plus anual", precio: "14,40", nota: "Equivale a USD 1,20 al mes", icono: CalendarDays },
  ];
  const basico = ["Dirección propia para tu perfil", "Enlaces a redes sociales y WhatsApp", "Plantillas gratuitas", "Foto de perfil y colores personalizados"];
  const plus = ["Fondo animado", "Insignia Plus en tu foto de perfil", "Visitas y clics por enlace", "Ocultar «Creado con Linkes.bio»"];
  const previstas = ["Fondos con imagen o video propio", "Botones animados y con imágenes", "Tipografías y plantillas exclusivas", "Estadísticas por país y dispositivo", "Enlaces programados", "Enlaces con contraseña", "Música con reproductor"];

  const gestion = (<>
        {aviso && <p className={styles.error} role="alert">{aviso}</p>}
        {tieneCliente && <button type="button" disabled={Boolean(cargando)} onClick={() => void continuar("portal")} className={styles.portal}>
          {cargando === "portal" ? "Abriendo Stripe…" : "Gestionar facturación"}
        </button>}
        {activo && <p className={styles.pie} aria-live="polite">Acceso vigente{fecha ? " hasta el " + fecha : ""}. Podrás elegir un plan al terminar tu acceso si no se renueva.</p>}
  </>);

  return (
    <section className={styles.fondo}>
      <div className={styles.contenido}>
        <Link href={publico ? "/perfil" : "/dashboard"} className={styles.volver}>
          <ArrowLeft size={17} aria-hidden="true" /> {publico ? "Volver a perfiles" : "Volver a mi panel"}
        </Link>
        <div className={styles.titulo}>
          <h1>{activo ? "Tu plan Perfil Plus" : publico ? <>Elige el plan para <span>tu perfil</span></> : <>Elige tu plan de <span>Perfil Plus</span></>}</h1>
          <p>{activo ? "Tu acceso a Perfil Plus está activo." : publico ? "Empieza gratis o descubre qué enlaces reciben más clics con Perfil Plus." : "Mantén tu perfil gratis o elige Plus para destacar tu foto y consultar tus estadísticas."}</p>
        </div>
        {activo && gestion}
        {activo && <h2 className="mt-8 mb-5 text-center text-2xl font-bold">Comparar planes de perfil</h2>}
        <div className={styles.tres}>
          {planes.map(({id, nombre, precio, nota, icono: Icono}) => (
            <article key={id} id={"plus-" + id} className={id === "anual" ? styles.anual : styles.tarjeta}>
              <div className={styles.fila}>
                <Icono size={26} aria-hidden="true" />
                {id === "anual" && <span>Ahorra 40 %</span>}
              </div>
              <h2>{nombre}</h2>
              <div className={styles.precio}><strong>${precio}</strong> USD / {id === "anual" ? "año" : "mes"}</div>
              <p>{nota}</p>
              <ul>
                {basico.map(texto => <li key={texto}><Check size={18} aria-hidden="true" />{texto}</li>)}
                {plus.map(texto => <li key={texto} className={id === "gratis" ? styles.excluida : undefined}>
                  {id === "gratis" ? <><X size={18} aria-hidden="true" /><span className="sr-only">No incluido: </span></>
                    : texto.startsWith("Insignia") ? <BadgeCheck size={18} fill="#1685f8" stroke="white" aria-hidden="true" />
                    : <Check size={18} aria-hidden="true" />}{texto}
                </li>)}
              </ul>
              <details className={styles.futuro}>
                <summary>En estudio para Plus</summary>
                <p>Estas ideas aún no están disponibles y no forman parte de la compra.</p>
                <ul>{previstas.map(texto => <li key={texto}>
                  {id === "gratis" ? <X size={16} aria-hidden="true" /> : <span aria-hidden="true">–</span>}{texto}
                </li>)}</ul>
              </details>
              {activo ? (id === "gratis" ? <Link className={styles.actual} href="/dashboard">Volver al panel</Link> :
                <button type="button" disabled style={{opacity:0.8,cursor:"not-allowed"}}>
                  <LockKeyhole size={16} aria-hidden="true" /> Plus activo
                </button>) : id === "gratis" && !publico ? (
                <Link className={styles.actual} href="/dashboard">Seguir con mi plan gratis <ArrowUpRight size={18} aria-hidden="true" /></Link>
              ) : <button type="button" disabled={Boolean(cargando)}
                onClick={() => id === "gratis" ? window.location.assign(accesoLinkes()) : void continuar(id)}>
                {cargando === id ? "Abriendo Stripe…" : id === "gratis" ? "Crear perfil gratis" : "Elegir plan " + id}
                <ArrowUpRight size={18} aria-hidden="true" />
              </button>}
            </article>
          ))}
        </div>
        {!activo && gestion}
        {!activo && <p className={styles.pie}><LockKeyhole size={15} aria-hidden="true" />
          {publico ? "Registro en Linkes.bio y pagos con Stripe." : "Los planes de pago se renuevan automáticamente. Confirma el pago en Stripe."}
        </p>}
      </div>
    </section>
  );
}
