import Link from "next/link";
import { ArrowUpRight, Check, Globe, LayoutTemplate, Link2, QrCode, ShoppingBag, Store } from "lucide-react";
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

type TarjetaPlan = {
  titulo: string;
  precio: string;
  periodo: string;
  nota?: string;
  prestaciones: string[];
  href: string;
  accion: string;
};

const beneficiosPerfilPlus = ["Foto o logo propios", "Estadísticas de visitas y clics", "Opción de ocultar el crédito de Catalagox"];

const planes: TarjetaPlan[] = [
  { titulo: "Página gratis", precio: "0", periodo: "", prestaciones: ["Página de bienvenida o perfil de enlaces", "Publicación con enlace de Catalagox"], href: registro, accion: "Crear cuenta" },
  { titulo: "Perfil Plus mensual", precio: "2", periodo: "/mes", prestaciones: beneficiosPerfilPlus, href: registro, accion: "Empezar con una página" },
  { titulo: "Perfil Plus anual", precio: "14,40", periodo: "/año", nota: "Ahorra 40 % frente al pago mensual", prestaciones: beneficiosPerfilPlus, href: registro, accion: "Empezar con una página" },
  ...PLANES_TIENDA.map((plan) => ({
    titulo: plan.title,
    precio: plan.price,
    periodo: plan.period,
    nota: "subPriceText" in plan ? plan.subPriceText : undefined,
    prestaciones: plan.features.slice(0, 4),
    href: "/suscripcion",
    accion: "Ver planes de tienda",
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
      <section id="planes" className="scroll-mt-20 border-y border-sky-100 bg-sky-50 px-5 py-16 text-slate-950 sm:px-8 lg:px-10" aria-labelledby="titulo-planes">
        <div className="mx-auto max-w-7xl">
          <h2 id="titulo-planes" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Planes de Catalagox</h2>
          <p className="mt-3 max-w-2xl text-slate-700">Publica una página gratis. Elige Perfil Plus si quieres más personalización o contrata un plan para vender con tu tienda online.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {planes.map(({ titulo, precio, periodo, nota, prestaciones, href, accion }) => (
              <article key={titulo} className="flex min-h-[355px] flex-col rounded-3xl border border-blue-800 bg-gradient-to-br from-slate-900 to-blue-950 p-7 text-white shadow-lg shadow-blue-950/15 sm:p-8">
                <h3 className="text-lg font-bold">{titulo}</h3>
                <p className="mt-3 text-sm text-sky-100"><strong className="text-4xl font-black text-white">USD {precio}</strong> {periodo}</p>
                {nota && <p className="mt-2 text-sm font-semibold text-sky-200">{nota}</p>}
                <ul className="my-6 space-y-3 border-t border-blue-800/70 pt-5">
                  {prestaciones.map((prestacion) => (
                    <li key={prestacion} className="flex gap-2 text-sm text-blue-50"><Check size={17} aria-hidden="true" className="shrink-0 text-sky-300" />{prestacion}</li>
                  ))}
                </ul>
                <Link href={href} className="mt-auto flex items-center justify-between gap-2 rounded-xl bg-sky-100 px-4 py-3 text-sm font-bold text-blue-950 hover:bg-white">{accion}<ArrowUpRight size={16} aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>
      <FloatingWhatsapp />
    </>
  );
}
