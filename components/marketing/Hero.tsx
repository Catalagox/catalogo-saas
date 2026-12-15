import Link from "next/link";
import styles from "./suscripcion/PlanesPerfil.module.css";
import { ArrowUpRight, CalendarDays, Crown, Check, Globe, LayoutTemplate, Link2, QrCode, ShoppingBag, Store } from "lucide-react";
import FloatingWhatsapp from "@/components/marketing/FloatingWhatsapp";
import SeccionTutoriales from "@/components/marketing/home/SeccionTutoriales";
import HeroPrincipal from "@/components/marketing/home/HeroPrincipal";
import WhatsAppPedidosSection from "@/components/marketing/home/WhatsAppPedidosSection";
import ExperienciaMovilSection from "@/components/marketing/home/ExperienciaMovilSection";
import SolucionesSection from "@/components/marketing/home/SolucionesSection";
import BeneficiosSection from "@/components/marketing/home/BeneficiosSection";
import EstadisticasSection from "@/components/marketing/home/EstadisticasSection";
import { PLANES_TIENDA } from "@/lib/planes-tienda";

const registro = "/auth?modo=registro";
const galeria = "/crear-pagina-web/plantillas";

const sitios = [
  { titulo: "Página de bienvenida", texto: "Presenta tu negocio y facilita que te contacten.", icono: Globe, demo: "bienvenida" },
  { titulo: "Perfil de enlaces", texto: "Reúne tus redes, contactos y enlaces en una sola página.", icono: Link2, demo: "perfil-enlaces" },
  { titulo: "Página de servicios", texto: "Muestra tus servicios y ayuda a tus clientes a pedir una cotización.", icono: LayoutTemplate },
  { titulo: "Tienda online", texto: "Muestra tus productos, organiza el stock y recibe pedidos por WhatsApp.", icono: Store, demo: "moderna" },
  { titulo: "Catálogo digital", texto: "Comparte tu colección, precios y fotos desde un solo enlace.", icono: ShoppingBag, demo: "clasica" },
  { titulo: "Menú QR", texto: "Comparte la carta de tu restaurante con un código QR.", icono: QrCode },
];

const basico = ["Página de bienvenida o perfil de enlaces", "Dirección propia", "Redes sociales y WhatsApp", "Foto de perfil y colores personalizados"];
const plus = [...basico, "Fondos animados", "Insignia Plus", "Estadísticas de visitas y clics", "Oculta «Creado con Linkes.bio»"];
const planes = [
  { titulo: "Página gratis", precio: "0", periodo: "", nota: "Sin tarjeta", prestaciones: basico, href: registro, accion: "Crear cuenta", icono: Link2, ahorro: "" },
  { titulo: "Perfil Plus mensual", precio: "2", periodo: "/mes", nota: "Pago mes a mes", prestaciones: plus, href: "/suscripcion/perfiles#plus-mensual", accion: "Ver Perfil Plus", icono: Crown, ahorro: "" },
  { titulo: "Perfil Plus anual", precio: "14,40", periodo: "/año", nota: "Equivale a USD 1,20 al mes", prestaciones: plus, href: "/suscripcion/perfiles#plus-anual", accion: "Ver Perfil Plus", icono: CalendarDays, ahorro: "40 %" },
  ...PLANES_TIENDA.map(plan => ({
    titulo: plan.title, precio: plan.price, periodo: plan.period,
    nota: plan.subPriceText ?? plan.badgeText,
    prestaciones: plan.features, href: "/suscripcion#plan-" + plan.key,
    accion: "Ver planes de tienda", ahorro: plan.key === "pro_annual" ? "10 %" : "",
    icono: plan.key === "pro_annual" ? CalendarDays : plan.key === "basic_monthly" ? Store : Crown,
  })),
];

export default function Hero() {
  return (
    <>
      <HeroPrincipal />
      <SeccionTutoriales />
      <WhatsAppPedidosSection />
      <ExperienciaMovilSection />
      <SolucionesSection />
      <section className="mx-auto max-w-7xl px-5 py-16 text-slate-950 sm:px-8 lg:px-10" aria-labelledby="tipos-de-sitio">
        <h2 id="tipos-de-sitio" className="text-3xl font-extrabold tracking-tight sm:text-4xl">¿Qué sitio quieres crear?</h2>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sitios.map(({ titulo, texto, icono: Icono, demo }) => (
            <article key={titulo} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6">
              <Icono size={39} aria-hidden="true" className="rounded-xl bg-emerald-50 p-2 text-emerald-800" />
              <h3 className="mt-4 text-lg font-bold">{titulo}</h3>
              <p className="mb-5 mt-2 text-sm leading-relaxed text-slate-600">{texto}</p>
              {demo ? (
                <Link href={`${galeria}?demo=${demo}`} aria-label={`Ver demo de ${titulo}`} className="mt-auto inline-flex w-fit items-center gap-2 text-sm font-bold text-emerald-800 hover:underline">
                  Ver demo <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              ) : (
                <button type="button" disabled className="mt-auto w-fit cursor-not-allowed rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-600">Demo próximamente</button>
              )}
            </article>
          ))}
        </div>
      </section>

      <BeneficiosSection />
      <EstadisticasSection />
      <section id="planes" className={`${styles.fondo} ${styles.portada}`} aria-labelledby="titulo-planes">
        <div className={styles.contenido}>
          <div className={styles.titulo}>
            <h2 id="titulo-planes">Planes de <span>Linkes.bio</span></h2>
            <p>Empieza con una página gratis, personaliza tu perfil o abre tu tienda online.</p>
          </div>
          <div className={styles.tres}>
            {planes.map(({ titulo, precio, periodo, nota, prestaciones, href, accion, icono: Icono, ahorro }) => (
              <article key={titulo} className={ahorro ? styles.anual : styles.tarjeta}>
                <div className={styles.fila}>
                  <Icono size={26} aria-hidden="true" />
                  {ahorro && <span>Ahorra {ahorro}</span>}
                </div>
                <h3>{titulo}</h3>
                <div className={styles.precio}><strong>${precio}</strong> USD {periodo}</div>
                <p>{nota}</p>
                <ul>{prestaciones.map(item => (
                  <li key={item}><Check size={18} aria-hidden="true" />{item}</li>
                ))}</ul>
                <Link href={href} className={styles.actual} aria-label={accion + " · " + titulo}>
                  {accion} <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
      <FloatingWhatsapp />
    </>
  );
}
