import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa6";
import Image from "next/image";
import Link from "next/link";


export default function Footer({ isLinkes = false, baseLinkes = "" }: { baseLinkes?: string; isLinkes?: boolean }) {
  const featuresHref = isLinkes ? "/perfil#como-funciona" : "/#tipos-de-sitio";
  const currentYear = new Date().getFullYear();

  const socialLinks = [
    {
      Icon: FaFacebookF,
      href: "https://www.facebook.com/profile.php?id=61571006050029",
      label: "Facebook",
    },
    {
      Icon: FaInstagram,
      href: "https://www.instagram.com/linkes.bio",
      label: "Instagram",
    },
    {
      Icon: FaTiktok,
      href: "https://www.tiktok.com/@linkes.bio",
      label: "TikTok",
    },
    {
      Icon: FaYoutube,
      href: "https://www.youtube.com/@linkesbio",
      label: "YouTube",
    },
  ];

  const grupos = [
    {
      titulo: "Producto",
      enlaces: [
        ["Perfil de enlaces", "/perfil"],
        ["Crear página web", "/crear-pagina-web"],
        [isLinkes ? "Cómo funciona" : "Catálogos digitales", featuresHref],
        [isLinkes ? "Preguntas frecuentes" : "Menús con QR", isLinkes ? "/perfil#preguntas" : featuresHref],
        ["Planes de tienda", "/suscripcion"], ["Planes de perfil", "/suscripcion/perfiles"],
      ],
    },
    { titulo: "Empresa", enlaces: [["Sobre nosotros", "/sobre-nosotros"], ["Contacto", "/contacto"]] },
    { titulo: "Legal", enlaces: [["Términos y condiciones", "/terminos"], ["Política de privacidad", "/privacidad"], ["Preferencias de cookies", "/privacidad#cookies"]] },
  ];

  return (
    <footer className="bg-[#091912] text-white">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-9 py-12 text-center sm:grid-cols-3 sm:text-left lg:grid-cols-[1.35fr_1fr_1fr_1fr] lg:py-16">
          <div className="flex flex-col items-center gap-4 sm:col-span-3 lg:col-span-1 lg:items-start">
            <Link href="/" aria-label="Linkes.bio, ir al inicio" className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400">
              <Image src="/portada/blanco.webp" alt="Linkes.bio" width={192} height={64} unoptimized className="h-auto w-44 lg:w-48" />
            </Link>
            <div className="flex flex-wrap justify-center gap-2">
              {socialLinks.map(({ Icon, href, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="grid size-11 place-items-center rounded-full border border-white/15 text-emerald-200 transition-colors hover:bg-emerald-300 hover:text-emerald-950">
                  <Icon size={18} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
          {grupos.map(({ titulo, enlaces }) => (
            <nav key={titulo} aria-label={titulo} className="min-w-0">
              <h2 className="mb-2 text-base font-semibold tracking-tight">{titulo}</h2>
              <ul className="space-y-2">
                {enlaces.map(([label, href]) => (
                  <li key={label}>
                    <Link href={baseLinkes + href}
                      className="inline-block py-1 text-[15px] leading-6 text-[#c2d3ca] underline-offset-4 transition-colors hover:text-emerald-200 hover:underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="border-t border-white/10 px-2 pt-6 pb-24 text-center text-sm sm:pb-7 sm:px-16 leading-6 text-[#aabeb3]">
          © {currentYear} Linkes.bio. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
