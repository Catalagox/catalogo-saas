
import type { Metadata } from "next";
import { createPageMetadata } from "@/components/marketing/seo/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Política de Privacidad | Linkes.bio",

  description:
    "Consulta la Política de Privacidad de Linkes.bio y conoce cómo protegemos los datos personales de los usuarios y de sus tiendas online.",

  path: "/privacidad",

  keywords: [
    "política de privacidad",
    "protección de datos personales",
    "privacidad ecommerce",
    "privacidad tienda online",
    "Linkes.bio",
    "Ley 25.326",
    "datos personales",
  ],
});

export default function PrivacidadPage() {
  return (
    <section className="min-h-screen bg-slate-50 text-slate-900 py-24 px-6 relative overflow-hidden">
      {/* Resplandor ambiental de fondo */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-emerald-200/30 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl mx-auto bg-white border border-slate-200 p-8 md:p-12 rounded-3xl shadow-xl relative z-10">
        <div className="border-b border-slate-100 pb-6 mb-8">
          <div className="inline-flex items-center rounded-full bg-emerald-100 border border-emerald-200 text-emerald-800 px-3 py-1 text-xs font-bold uppercase tracking-wider mb-4">
            Protección de Datos
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight">
            Política de Privacidad
          </h1>

          <p className="text-slate-500 text-sm mt-3 font-medium">
            En cumplimiento con la Ley 25.326 de Protección de Datos Personales de la República Argentina.
          </p>
        </div>

        <div className="space-y-8 text-slate-600 leading-relaxed font-normal">
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span className="text-emerald-600">1.</span> Datos Recopilados
            </h2>

            <p className="mb-3">
              En <strong className="text-slate-900">Linkes.bio</strong> recopilamos la información estrictamente necesaria para la creación, configuración y funcionamiento de tu <strong className="text-slate-900">tienda online</strong>:
            </p>

            <ul className="list-disc pl-6 space-y-2 marker:text-emerald-600">
              <li>Nombre, apellido y datos de contacto del titular de la tienda.</li>
              <li>Correo electrónico y credenciales de acceso.</li>
              <li>Información del comercio (nombre de la tienda, logo, catálogo de productos y precios).</li>
              <li>Número de teléfono/WhatsApp asignado para la recepción de pedidos.</li>
              <li>Datos de facturación y transacciones (procesados de forma segura mediante pasarelas externas).</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span className="text-emerald-600">2.</span> Finalidad del Tratamiento
            </h2>

            <p>
              Los datos de cuenta se utilizan para habilitar y administrar tus cuentas en la plataforma, procesar las suscripciones activas de tu tienda online, brindar soporte técnico continuo y enviar notificaciones operativas relevantes sobre el servicio de <strong className="text-slate-900">Linkes.bio</strong>.
            </p>
            <p className="mt-3">
              Para proteger el registro, el acceso y la recuperación de tu cuenta frente al abuso,
              usamos Cloudflare Turnstile. La verificación puede ejecutarse en segundo plano
              y analizar señales de tu navegador y conexión. Consultá el{" "}
              <a className="underline" href="https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/">
                Anexo de privacidad de Cloudflare Turnstile
              </a>.
            </p>
            <p className="mt-3">Con tu consentimiento, Google Analytics utiliza cookies para medir las visitas, el origen del tráfico y el uso del registro y del editor de Linkes.bio. Podés rechazar esta medición o cambiar tu elección en Preferencias de Analytics en esta página.</p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span className="text-emerald-600">3.</span> Protección de la Información
            </h2>

            <p>
              Implementamos medidas de seguridad técnicas, administrativas y organizativas para salvaguardar la información personal y los datos del catálogo de tu tienda virtual contra accesos no autorizados, alteraciones, divulgaciones o destrucciones indebidas.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span className="text-emerald-600">4.</span> Derechos del Usuario (ARCO)
            </h2>

            <p>
              El titular de los datos personales tiene la facultad de ejercer los derechos de acceso, rectificación, actualización y supresión de sus datos en cualquier momento, enviando una solicitud formal a través de nuestros canales oficiales de contacto, conforme a lo establecido en la Ley 25.326.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span className="text-emerald-600">5.</span> Conservación y Eliminación
            </h2>

            <p>
              Los datos vinculados a tu tienda online se conservarán de manera segura mientras mantengas una cuenta activa en <strong className="text-slate-900">Linkes.bio</strong> o hasta que solicites expresamente la baja del servicio y eliminación de tus registros.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
