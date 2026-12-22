"use client";
import { iniciarCheckout } from "@/components/analitica/Medicion";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Store, Crown, CalendarDays, Check } from "lucide-react";

import { supabase } from "@/lib/supabaseClient";
import { PLANES_TIENDA } from "@/lib/planes-tienda";
import styles from "./PlanesPerfil.module.css";
import BotonSuscripcionPortal from "@/components/dashboard/ajustes/BotonSuscripcionPortal";

interface EstadoSuscripcion {
  puedeElegirPaginaGratis?: boolean;
  tieneTienda?: boolean;
  multisitioActivo?: boolean;
  tieneClienteStripe: boolean;
  tieneSuscripcionEnCurso: boolean;
}

type PlanKey = "basic_monthly" | "pro_monthly" | "pro_annual";

export default function SuscripcionClient({ cuenta = "" }: { cuenta?: string }) {
  const router = useRouter();

  const [iniciarTienda, setIniciarTienda] = useState(false);
  const [puedeElegirGratis, setPuedeElegirGratis] = useState(false);
  const [cambiandoGratis, setCambiandoGratis] = useState(false);
  const [errorCambio, setErrorCambio] = useState("");
  const [loadingPlan, setLoadingPlan] = useState<string>("");
  const [revisandoCuenta, setRevisandoCuenta] = useState(!cuenta);
  const [errorCuenta, setErrorCuenta] = useState("");

  const [tieneClienteStripe, setTieneClienteStripe] = useState(false);
  const [tieneSuscripcionEnCurso, setTieneSuscripcionEnCurso] =
    useState(false);

  useEffect(() => {
    if (cuenta) return;
    let activo = true;

    const revisarCuenta = async () => {
      try {
        const response = await fetch("/api/checkout", {
          method: "GET",
          cache: "no-store",
        });

        const data = (await response.json()) as
          | EstadoSuscripcion
          | { error?: string };

        if (!response.ok) {
          throw new Error(
            "error" in data
              ? data.error || "No pudimos comprobar tu suscripción."
              : "No pudimos comprobar tu suscripción."
          );
        }

        if (activo) {
          const estado = data as EstadoSuscripcion;
          setPuedeElegirGratis(Boolean(estado.puedeElegirPaginaGratis));
          setIniciarTienda(Boolean(estado.multisitioActivo && !estado.tieneTienda));

          setTieneClienteStripe(
            Boolean(estado.tieneClienteStripe)
          );

          setTieneSuscripcionEnCurso(
            Boolean(estado.tieneSuscripcionEnCurso)
          );

          setErrorCuenta("");
        }
      } catch (error) {
        console.error(
          "Error al revisar la suscripción:",
          error
        );

        if (activo) {
          setErrorCuenta(
            "No pudimos comprobar tu suscripción. Recarga la página para intentarlo de nuevo."
          );
        }
      } finally {
        if (activo) {
          setRevisandoCuenta(false);
        }
      }
    };

    revisarCuenta();

    return () => {
      activo = false;
    };
  }, [cuenta]);

  const handleSuscribirse = async (planKey: PlanKey) => {
    if (
      revisandoCuenta ||
      Boolean(errorCuenta) ||
      tieneSuscripcionEnCurso ||
      loadingPlan || cambiandoGratis
    ) {
      return;
    }

    if (cuenta) {
      window.location.assign(cuenta + "/suscripcion#plan-" + planKey);
      return;
    }
    setLoadingPlan(planKey);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/auth");
        return;
      }

      if (iniciarTienda) { router.push("/onboarding?nuevo=tienda"); return; }
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ planKey }),
      });

      const data = await response.json();

      if (!response.ok || !data.url) {
        if (response.status === 409) {
          // Un 409 también puede indicar que el alta de la tienda está incompleta.
          if (typeof data.error === "string" && data.error.includes("suscripción en curso")) setTieneSuscripcionEnCurso(true);
        }

        throw new Error(
          data.error ||
            "Ocurrió un error al iniciar el proceso de pago."
        );
      }

      iniciarCheckout(data.medicion);
      window.location.assign(data.url);
    } catch (error) {
      console.error("Error en la suscripción:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al conectar con el servidor de pago."
      );
    } finally {
      setLoadingPlan("");
    }
  };

  async function elegirGratis() {
    if (loadingPlan || cambiandoGratis || !puedeElegirGratis) return;
    setCambiandoGratis(true);
    setErrorCambio("");

    try {
      const response = await fetch("/api/checkout/elegir-pagina-gratis", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No pudimos cambiar a una página gratuita.");
      router.replace("/dashboard/plantillas");
      router.refresh();
    } catch (error) {
      setErrorCambio(error instanceof Error ? error.message : "No pudimos cambiar a una página gratuita.");
      setCambiandoGratis(false);
    }
  }

  const deshabilitarPlanes =
    revisandoCuenta ||
    Boolean(errorCuenta) ||
    tieneSuscripcionEnCurso ||
    loadingPlan !== "" || cambiandoGratis;

  return (
    <section className={styles.fondo}>
      <div className={styles.contenido}>
        <div className={styles.opciones}>
          <button type="button" className={styles.volver} onClick={() => cuenta ? router.push("/") : router.back()} disabled={cambiandoGratis}>
            <ArrowLeft size={18} aria-hidden="true" /> Volver
          </button>
          {puedeElegirGratis ? (
            <button type="button" className={styles.volver} onClick={() => void elegirGratis()} disabled={Boolean(loadingPlan) || cambiandoGratis}>
              {cambiandoGratis ? "Abriendo plantillas…" : "Elegir una página gratis"}
            </button>
          ) : !revisandoCuenta && (
            <Link className={styles.volver} href={cuenta + "/crear-pagina-web/plantillas#paginas-web"}>Ver plantillas de páginas gratis</Link>
          )}
        </div>
        {errorCambio && <p role="alert" className={styles.error}>{errorCambio}</p>}
        <div className={styles.titulo}>
          <h1>Elige el plan para <span>tu tienda</span></h1>
          <p>Publica tus productos y recibe pedidos por WhatsApp sin comisiones por venta.</p>
        </div>

        {/* Error de comprobación */}
        {errorCuenta && (
          <div
            role="alert"
            className="mx-auto mb-8 max-w-4xl rounded-xl border border-amber-200 bg-amber-50 p-4 text-center text-sm font-medium text-amber-900"
          >
            {errorCuenta}
          </div>
        )}

        {/* Aviso de suscripción existente */}
        {tieneSuscripcionEnCurso && (
          <div className="mx-auto mb-8 max-w-4xl rounded-xl border border-blue-200 bg-blue-50 p-4 text-center text-sm font-medium text-blue-900">
            Ya tienes una suscripción o un pago pendiente.
            Puedes gestionar tu facturación desde el portal de Stripe.
          </div>
        )}

        {/* Tarjetas de precios */}
        <div className={styles.tres}>
          {PLANES_TIENDA.map(plan => {
            const anual = plan.key === "pro_annual";
            const Icono = anual ? CalendarDays : plan.key === "basic_monthly" ? Store : Crown;
            return (
              <article id={"plan-" + plan.key} key={plan.key} className={anual ? styles.anual : styles.tarjeta}>
                <div className={styles.fila}>
                  <Icono size={26} aria-hidden="true" />
                  {anual && <span>Ahorra 10 %</span>}
                </div>
                <h2>{plan.title}</h2>
                <div className={styles.precio}><strong>${plan.price}</strong> USD {plan.period}</div>
                <p>{plan.subPriceText ?? plan.badgeText}</p>
                <ul>{plan.features.map(item => (
                  <li key={item}><Check size={18} aria-hidden="true" />{item}</li>
                ))}</ul>
                <button type="button" disabled={deshabilitarPlanes} onClick={() => void handleSuscribirse(plan.key)}>
                  {loadingPlan === plan.key ? "Abriendo Stripe…" : "Elegir " + plan.title}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>

        {/* Acceso al portal de Stripe */}
        {tieneClienteStripe && (
          <div className="mx-auto mt-10 max-w-4xl rounded-lg border border-white/15 bg-neutral-900 p-6 text-center shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-white">
              {tieneSuscripcionEnCurso
                ? "Ya tienes una suscripción"
                : "Gestiona tu facturación"}
            </h2>

            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-neutral-300">
              {tieneSuscripcionEnCurso
                ? "Si tienes un pago pendiente, puedes actualizar tu tarjeta. También puedes revisar tus pagos o cancelar tu suscripción desde Stripe."
                : "Puedes revisar tus pagos anteriores en Stripe. Si quieres volver a contratar un plan, selecciona una de las opciones de arriba."}
            </p>

            <div className="mt-5">
              <BotonSuscripcionPortal />
            </div>
          </div>
        )}

        {/* Soporte */}
        <p className="mt-16 text-center text-sm text-neutral-300">
          ¿Tienes alguna duda sobre nuestras tiendas online?{" "}
          <Link
            href="/contacto"
            className="font-bold text-[#1ed760] transition-colors hover:underline"
          >
            Habla con nuestro equipo
          </Link>
        </p>
      </div>

    </section>
  );
}