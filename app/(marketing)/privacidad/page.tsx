
import Presencia from "@/components/analitica/Presencia";
import { PreferenciasCookies } from "@/components/analitica/Medicion";
import type { Metadata } from "next";
import { createPageMetadata } from "@/components/marketing/seo/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Política de Privacidad | Linkes.bio",

  description:
    "Consulta la Política de Privacidad de Linkes.bio y conoce cómo protegemos los datos personales en cuentas, perfiles, páginas y tiendas.",

  path: "/privacidad",

  keywords: [
    "política de privacidad",
    "protección de datos personales",
    "privacidad ecommerce",
    "privacidad tienda online",
    "Linkes.bio",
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
            Actualizada el 30 de diciembre de 2026 · Para usuarios de todos los países
          </p>
        </div>

        <div className="space-y-8 text-slate-600 leading-relaxed font-normal">
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">1. Quién gestiona tus datos</h2>
            <p>Linkes.bio opera desde Argentina y ofrece servicios en distintos países. Gestionamos los datos de tu cuenta y de tu relación con la plataforma. Para consultas de privacidad, escribe a <a className="underline" href="mailto:gealoox@gmail.com">gealoox@gmail.com</a>.</p>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">2. Tu cuenta y tus publicaciones</h2>
            <p>Usamos tu correo, nombre de usuario y datos de acceso para identificarte, prestar el servicio y atender solicitudes. Si eliges acceder con Google, recibimos datos básicos de tu perfil. Necesitamos un medio de acceso para crear tu cuenta. Puedes elegir qué fotos, enlaces y datos de contacto publicar. Una página pública puede aparecer en buscadores.</p>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">3. Tiendas, pedidos y pagos</h2>
            <p>Procesamos la información del catálogo y los datos de contacto y pedido necesarios para comunicar la compra al vendedor. Consulta al comercio sobre el uso que hace de tus datos. Si continúas por WhatsApp, también se aplican sus condiciones. Stripe procesa los pagos de suscripciones y recibimos información sobre el plan y su estado.</p>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">4. Seguridad y funcionamiento</h2>
            <p>Usamos almacenamiento y cookies necesarios para mantener la sesión y recordar tus preferencias. Para prevenir abusos en el registro, acceso y recuperación, Cloudflare Turnstile puede analizar señales del navegador y la conexión en segundo plano. Consulta el <a className="underline" href="https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/">anexo de privacidad de Cloudflare Turnstile</a>.</p>
          </div>
          <div id="cookies" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 mb-3">5. Cookies opcionales y estadísticas</h2>
            <p>Solo si aceptas la medición opcional, activamos la etiqueta vinculada de Google Analytics y Google Ads para medir visitas, procedencia de campañas y resultados, como registros, apertura del editor, publicaciones o compras confirmadas. Google puede utilizar cookies e identificadores de clic y del navegador para esa medición. No habilitamos los permisos para personalizar anuncios ni enviamos el correo o el nombre de tu cuenta en estos eventos. Puedes rechazar esta medición y usar el servicio igualmente. Conservamos la elección durante 180 días en una cookie propia de linkes.bio; puedes modificarla o retirarla en cualquier momento con el botón siguiente. La retirada detiene la medición futura y elimina las cookies de medición accesibles del sitio. Los perfiles Plus pueden contar visitas y clics por separado, mediante el identificador del perfil y del enlace.</p>
            <PreferenciasCookies />
            <p className="mt-3 text-sm">Más información sobre <a className="underline" href="https://policies.google.com/technologies/partner-sites?hl=es" target="_blank" rel="noopener noreferrer">cómo utiliza Google los datos de sitios asociados</a>.</p>
            <p className="mt-4">Por separado, puedes compartir tu última sección y hora de actividad para ayudarnos a detectar dificultades al crear un sitio. La administración podrá verlas junto a tu cuenta. Solo guardamos la última señal, visible durante 24 horas. Se elimina al consultar el directorio después de ese plazo o se reemplaza con una nueva señal. Puedes retirar el permiso aquí. Esta opción es independiente de Google Analytics.</p>
            <p className="mt-4">Las páginas públicas elegibles ofrecen estadísticas opcionales de audiencia propias de Linkes.bio. Si las aceptas, registramos el país aproximado de la conexión informado por el alojamiento, una categoría de dispositivo, una categoría de procedencia (incluido QR), la fecha y hora en UTC y una estimación de navegadores por día. No guardamos la IP, el agente de usuario completo ni URLs de referencia en estos informes. Se guarda una preferencia para ese sitio y un identificador aleatorio distinto cada día en el navegador; en la base solo se conserva temporalmente su hash por sitio y día para evitar recuentos repetidos. Las huellas antiguas se purgan por lotes al recibir nuevas muestras en la plataforma o durante el mantenimiento. Los titulares ven datos agrupados, no la identidad de los visitantes. Puedes retirar el permiso desde «Preferencias de estadísticas» en el mismo sitio; se elimina el identificador local y se detienen futuras muestras. No se reconstruyen ni eliminan retrospectivamente los agregados. Esta opción es independiente de Google Analytics y de los conteos básicos de visitas de perfiles y tiendas.</p>
            <Presencia preferencias />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">6. Por qué usamos los datos</h2>
            <p>Según la legislación aplicable, tratamos datos para prestar el servicio contratado, cumplir obligaciones legales y proteger las cuentas frente al fraude por interés legítimo cuando corresponda. La analítica opcional se basa en tu consentimiento. Retirarlo afecta a la medición futura.</p>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">Comunicaciones comerciales opcionales</h2>
            <p>Solo utilizaremos tu correo para enviarte novedades, plantillas y ofertas si has aceptado expresamente recibirlas. Registramos tu elección, el correo verificado, la versión del texto y la fecha del cambio para respetar tu preferencia. Puedes aceptar o retirar tu permiso desde <a className="underline" href="https://linkes.bio/dashboard/preferencias-correo">Preferencias de correo</a>, iniciando sesión, o solicitar ayuda en <a className="underline" href="mailto:contacto@linkes.bio">contacto@linkes.bio</a>. No afecta los mensajes necesarios para tu cuenta, seguridad, pagos o servicio. Utilizamos Resend para el envío de campañas cuando están habilitadas. Registramos el estado de entrega, rebotes, quejas y bajas, y revisamos el historial comercial para seleccionar destinatarios. Cada mensaje comercial permite cancelar la suscripción sin iniciar sesión. Conservamos los datos necesarios para respetar las bajas y evitar nuevos envíos no deseados.</p>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">7. Proveedores y transferencias internacionales</h2>
            <p>Usamos Vercel para el alojamiento y Supabase para la autenticación, las bases de datos y los archivos. Estos y otros proveedores mencionados pueden procesar información fuera de tu país. Puedes solicitar información sobre los destinos y las garantías aplicables mediante nuestro contacto de privacidad.</p>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">8. Conservación y eliminación</h2>
            <p>Conservamos los datos de cuenta y contenido mientras sean necesarios para prestar el servicio. Puedes solicitar la baja y eliminación. Algunos registros pueden conservarse para cumplir plazos fiscales, gestionar disputas o investigar incidentes mientras sea necesario. Cerrar una cuenta no elimina copias que terceros hayan guardado de páginas públicas.</p>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">9. Tus derechos en distintos países</h2>
            <p>Puedes solicitar acceso, corrección, actualización o eliminación. Según las normas aplicables también puedes oponerte al tratamiento, pedir su limitación o solicitar la portabilidad. Escribe desde el correo de tu cuenta e indica qué necesitas, sin incluir contraseñas ni códigos. Podemos verificar tu identidad. Puedes reclamar ante la autoridad competente de tu país. En Argentina se aplica la Ley 25.326 y puedes acudir a la Agencia de Acceso a la Información Pública.</p>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">10. Menores de edad</h2>
            <p>Si la ley de tu país requiere autorización de un adulto responsable para utilizar el servicio, solicítala antes de registrarte. Si crees que un menor publicó datos personales sin autorización, contáctanos para revisar el caso.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
