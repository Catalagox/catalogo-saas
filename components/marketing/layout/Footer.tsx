import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa6";
import Image from "next/image";
import { FiArrowUpRight } from "react-icons/fi";
import Link from "next/link";


export default function Footer({ isLinkes = false, baseLinkes = "" }: { baseLinkes?: string; isLinkes?: boolean }) {
  const featuresHref = isLinkes ? "/#como-funciona" : "/#tipos-de-sitio";
  const currentYear = new Date().getFullYear();

  const socialLinks = [
    {
      Icon: FaFacebookF,
      href: "https://www.facebook.com/profile.php?id=61571006050029",
      label: "Facebook",
    },
    {
      Icon: FaInstagram,
      href: "https://www.instagram.com/catalago.x/",
      label: "Instagram",
    },
    {
      Icon: FaTiktok,
      href: "https://www.tiktok.com/@catalagox",
      label: "TikTok",
    },
    {
      Icon: FaYoutube,
      href: "https://www.youtube.com/@Catalagox",
      label: "YouTube",
    },
  ];

  const perfil = {
    nombre: "Linkes.bio", logo: "/logo-linkes.bio/logo.png",
    texto: "Reúne tus redes, videos y WhatsApp en un solo enlace.",
    href: isLinkes ? baseLinkes + "/" : "https://linkes.bio/",
  };
  const tienda = {
    nombre: "Catalagox", logo: "/Logotipo/logo-negro.png",
    texto: "Crea tu tienda online y recibe pedidos por WhatsApp.",
    href: isLinkes ? "https://www.catalagox.com/" : "/",
  };
  const marcas = isLinkes ? [perfil, tienda] : [tienda, perfil];
  const grupos = [
    {
      titulo: "Producto",
      enlaces: [
        [isLinkes ? "Cómo funciona" : "Catálogos digitales", featuresHref],
        [isLinkes ? "Preguntas frecuentes" : "Menús con QR", isLinkes ? "/#preguntas" : featuresHref],
        ["Planes y precios", "/suscripcion"],
      ],
    },
    { titulo: "Empresa", enlaces: [["Sobre nosotros", "/sobre-nosotros"], ["Contacto", "/contacto"]] },
    { titulo: "Legal", enlaces: [["Términos y condiciones", "/terminos"], ["Política de privacidad", "/privacidad"]] },
  ];

  return (
    <footer className="bg-[#091912] text-white">
      <div className="border-y border-emerald-950/10 bg-[#f2f8f4] text-[#102d20]">
        <div className="mx-auto grid max-w-7xl divide-y divide-emerald-950/10 px-6 md:grid-cols-2 md:divide-x md:divide-y-0">
          {marcas.map(({ nombre, logo, texto, href }) => (
            <a key={nombre} href={href}
              className="group flex items-center justify-between gap-4 py-6 outline-offset-2 transition-colors hover:text-emerald-800 md:py-9 md:first:pr-10 md:last:pl-10">
              <div>
                <Image src={logo} alt={nombre} width={162} height={54} className="-ml-1 h-auto w-36 sm:w-[162px]" />
                <p className="mt-1 max-w-sm text-sm leading-6 text-[#405c50]">{texto}</p>
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-emerald-950/15 transition-colors group-hover:bg-[#123e2b] group-hover:text-white">
                <FiArrowUpRight size={21} aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-2 gap-x-5 gap-y-9 py-12 lg:grid-cols-[1.35fr_1fr_1fr_1fr] lg:py-16">
          <div className="col-span-2 lg:col-span-1">
            <h2 className="text-base font-semibold tracking-tight">Sigue a Catalagox</h2>
            <div className="mt-5 flex gap-2">
              {socialLinks.map(({ Icon, href, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="grid size-11 place-items-center rounded-full border border-white/15 text-emerald-200 transition-colors hover:bg-emerald-300 hover:text-emerald-950">
                  <Icon size={18} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
          {grupos.map(({ titulo, enlaces }) => (
            <nav key={titulo} aria-label={titulo} className="last:col-span-2 lg:last:col-span-1">
              <h2 className="mb-4 text-base font-semibold tracking-tight">{titulo}</h2>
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
        <p className="border-t border-white/10 py-6 pr-16 text-sm leading-6 text-[#aabeb3]">
          © {currentYear} {marcas[0].nombre}. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
