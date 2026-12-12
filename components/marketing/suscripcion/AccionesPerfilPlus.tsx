"use client";

import { accesoLinkes, type PeriodoPlus } from "@/lib/sitios/acceso-linkes";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, LockKeyhole, BadgeCheck, Crown, Link2, CalendarDays } from "lucide-react";
import styles from "./PlanesPerfil.module.css";

export default function AccionesPerfilPlus({ activo, tieneCliente, cuenta = "" }: { cuenta?: string; activo: boolean; tieneCliente: boolean }) {
  const [cargando, setCargando] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");

  async function continuar(periodo: PeriodoPlus | "portal") {
    if (cargando) return;
    if (cuenta && periodo !== "portal") {
      window.location.assign(cuenta + accesoLinkes(true, periodo));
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
  const basico = ["Dirección propia para tu perfil", "Enlaces a tus redes y WhatsApp", "Plantillas gratuitas"];
  const plus = ["Todos los beneficios del perfil gratis", "Insignia Plus en tu foto de perfil", "Visitas a tu perfil", "Clics por enlace", "Oculta «Creado con Linkes.bio»"];

  return (
    <section className={styles.fondo}>
      <div className={styles.contenido}>
        <Link href={cuenta ? "/" : "/dashboard"} className={styles.volver}>
          <ArrowLeft size={17} aria-hidden="true" /> {cuenta ? "Volver al inicio" : "Volver a mi panel"}
        </Link>
        <div className={styles.titulo}>
          <h1>{activo ? "Tu plan Perfil Plus" : cuenta ? <>Elige el plan para <span>tu perfil</span></> : <>Elige tu plan de <span>Perfil Plus</span></>}</h1>
          <p>{activo ? "Tu suscripción está activa." : cuenta ? "Empieza gratis o descubre qué enlaces reciben más clics con Perfil Plus." : "Mantén tu perfil gratis o elige Plus para destacar tu foto y consultar tus estadísticas."}</p>
        </div>
        {!activo && <div className={styles.tres}>
          {planes.map(({id, nombre, precio, nota, icono: Icono}) => (
            <article key={id} id={"plus-" + id} className={id === "anual" ? styles.anual : styles.tarjeta}>
              <div className={styles.fila}>
                <Icono size={26} aria-hidden="true" />
                {id === "anual" && <span>Ahorra 40 %</span>}
              </div>
              <h2>{nombre}</h2>
              <div className={styles.precio}><strong>${precio}</strong> USD / {id === "anual" ? "año" : "mes"}</div>
              <p>{nota}</p>
              <ul>{(id === "gratis" ? basico : plus).map(texto =>
                <li key={texto}>{texto.startsWith("Insignia") ? <BadgeCheck size={18} style={{ color: "white" }} fill="#1685f8" stroke="white" aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}{texto}</li>
              )}</ul>
              {id === "gratis" && !cuenta ? (
                <Link className={styles.actual} href="/dashboard">Seguir con mi plan gratis <ArrowUpRight size={18} aria-hidden="true" /></Link>
              ) : <button type="button" disabled={Boolean(cargando)}
                onClick={() => id === "gratis" ? window.location.assign(cuenta + accesoLinkes()) : void continuar(id)}>
                {cargando === id ? "Abriendo Stripe…" : id === "gratis" ? "Crear perfil gratis" : "Elegir plan " + id}
                <ArrowUpRight size={18} aria-hidden="true" />
              </button>}
            </article>
          ))}
        </div>}
        {aviso && <p className={styles.error} role="alert">{aviso}</p>}
        {tieneCliente && <button type="button" disabled={Boolean(cargando)} onClick={() => void continuar("portal")} className={styles.portal}>
          {cargando === "portal" ? "Abriendo Stripe…" : "Gestionar suscripción"}
        </button>}
        {activo && !tieneCliente && <p className={styles.pie}>Tu perfil ya tiene acceso a las funciones Plus.</p>}
        {!activo && <p className={styles.pie}><LockKeyhole size={15} aria-hidden="true" />
          {cuenta ? "Registro en Catalagox y pagos con Stripe." : "Los planes de pago se renuevan automáticamente. Confirma el pago en Stripe."}
        </p>}
      </div>
    </section>
  );
}
