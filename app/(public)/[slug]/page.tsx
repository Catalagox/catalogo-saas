import { canonica } from "@/lib/sitios/seo-publico";
import { JsonLd } from "@/components/marketing/seo/DatosSeo";
import BloquesPagina from "@/components/public/BloquesPagina";
import { cargarBloques, esBienvenidaServicios, esPerfilEnlaces, leerDisenoPerfil, obtenerFotoPerfil } from "@/lib/sitios/bloques";
import { imagenPortadaBienvenida } from "@/lib/sitios/bienvenida";
import { cache } from "react";
import { esHostLinkes } from "@/lib/sitios/direccion-publica";
import { headers } from "next/headers";
import type { Metadata } from "next";

import { createClient } from "@/lib/supabase/server";
import { obtenerDisenoPublicado } from "@/lib/tienda-diseno/server";

import TiendaClient from "@/components/public/TiendaClient";
import TiendaLayout from "@/components/public/TiendaLayout";
import AudienciaPublica from "@/components/public/AudienciaPublica";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{
    qr?: string;
  }>;
}

// Consulta el diseño publicado en cada visita.
export const dynamic = "force-dynamic";

function getLogoUrl(logoPath?: string | null): string {
  if (!logoPath) {
    return "https://linkes.bio/logo-linkes.bio/android-chrome-512x512.png";
  }

  if (logoPath.startsWith("http://") || logoPath.startsWith("https://")) {
    return logoPath;
  }

  const archivoCodificado = encodeURIComponent(logoPath);

  return `https://yhlqooguctlzorinsxde.supabase.co/storage/v1/object/public/logos/${archivoCodificado}`;
}

function limpiarHost(valor: string | null): string {
  if (!valor) return "";

  return valor
    .split(",")[0]
    .trim()
    .toLowerCase()
    .split(":")[0]
    .replace(/\.$/, "");
}

function usaRutaConSlug(host: string): boolean {
  return (
    !host ||
    esHostLinkes(host) ||
    host === "catalagox.com" ||
    host === "www.catalagox.com" ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".vercel.app")
  );
}

async function obtenerHostActual(): Promise<string> {
  const headersList = await headers();

  return limpiarHost(
    headersList.get("x-forwarded-host") ?? headersList.get("host"),
  );
}

function obtenerUrlTienda(host: string, slug: string): string {

  if (!usaRutaConSlug(host)) {
    return `https://${host}`;
  }

  return `https://${esHostLinkes(host) ? "linkes.bio" : "catalagox.com"}/${slug}`;
}

const getCatalogo = cache(async (slug: string) => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("catalogos")
    .select(
      `
      id,
      nombre,
      logo,
      user_id,
      estilo_menu,
      slug,
      color_primario,
      color_fondo,
      color_header,
      color_text_header,
      color_border_header,
      color_footer,
      color_texto,
      color_precio,
      color_hamburguesa,
      color_tarjeta,
      color_categoria,
      color_lupa,
      color_fondo_categoria,
      color_texto_categoria,
      color_border_categoria,
      whatsapp,
      instagram,
      facebook,
      tiktok,
      youtube,
      plan_vence_el,
      suscripcion_activa,
      subscription_status,
      pais_code
    `,
    )
    .eq("slug", slug)
    .or("tipo_sitio.eq.tienda,tipo_sitio.is.null")
    .maybeSingle();

  if (error) {
    console.error("Error cargando la tienda:", error);
    return null;
  }

  if (!data) return null;

  const { data: accesoGratis, error: accesoGratisError } = await supabase.rpc(
    "catalogo_con_acceso_gratis",
    {
      p_catalogo_id: data.id,
    },
  );

  if (accesoGratisError) {
    console.error("Error comprobando el acceso gratis:", accesoGratisError);
    return null;
  }

  const fechaVencimiento = data.plan_vence_el
    ? new Date(data.plan_vence_el)
    : null;

  const vencida =
    !fechaVencimiento ||
    Number.isNaN(fechaVencimiento.getTime()) ||
    fechaVencimiento.getTime() < Date.now();

  const suscripcionPermitida =
    data.subscription_status === "active" ||
    data.subscription_status === "trialing" ||
    data.subscription_status === "trial";

  const accesoPorSuscripcion =
    data.suscripcion_activa && suscripcionPermitida && !vencida;

  if (!accesoPorSuscripcion && accesoGratis !== true) {
    return null;
  }

  return {
    ...data,
    logoUrl: getLogoUrl(data.logo),
  };
});

const getCategoriasConProductos = cache(async (catalogoId: string) => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("categorias")
    .select(
      `
        id,
        nombre,
        productos (
          id,
          nombre,
          descripcion,
          precio,
          imagen_url,
          disponible,
          stock,
          slug
        )
      `,
    )
    .eq("catalogo_id", catalogoId)
    .order("created_at");

  if (error) {
    console.error("Error cargando categorías:", error);
    return null;
  }

  return data;
});

async function registrarEstadistica(catalogoId: string, userId: string, isQr: boolean) {
  try {
    const supabase = await createClient();

    const inserts = [
      {
        user_id: userId,
        catalogo_id: catalogoId,
        tipo: "menu_view",
      },
    ];

    if (isQr) {
      inserts.push({
        user_id: userId,
        catalogo_id: catalogoId,
        tipo: "qr_scan",
      });
    }

    const { error } = await supabase.from("estadisticas").insert(inserts);

    if (error) {
      console.error("Error registrando estadística:", error);
    }
  } catch (error) {
    console.error("Error registrando estadística:", error);
  }
}

const obtenerPaginaPublicada = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("obtener_bloques_publicados", { p_slug: slug })
    .maybeSingle<{ titulo: string; texto_boton: string; url_boton: string; bloques: unknown }>();

  if (error) console.error("No se pudo consultar la página publicada:", error.message);
  return error ? null : data;
});

const obtenerPerfilPlusPublico = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("perfil_plus_publico", { p_slug: slug });
  return data === true;
});

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const [{ slug }, host] = await Promise.all([params, obtenerHostActual()]);

  if (!slug) return {};

  const pagina = await obtenerPaginaPublicada(slug);
  if (pagina) {
    const bloques = cargarBloques(pagina);
    const perfil = esPerfilEnlaces(bloques);
    const titulo = bloques.find((bloque) => bloque.tipo === "titulo" && !bloque.rol && bloque.texto.trim())?.texto.trim() || pagina.titulo;
    const descripcion = bloques.find((bloque) => bloque.tipo === "texto" && bloque.texto.trim())
      ?.texto.trim().replace(/\s+/g, " ").slice(0, 160)
      || (perfil ? `Encuentra los enlaces y las formas de contacto de ${titulo}.` : `Conoce más sobre ${titulo} en su página web.`);
    const url = await canonica(slug) ?? obtenerUrlTienda(host, slug);
    const diseno = leerDisenoPerfil(bloques);
    const bienvenida = esBienvenidaServicios(bloques);
    const foto = bienvenida ? imagenPortadaBienvenida(diseno)
      : perfil ? obtenerFotoPerfil(diseno) : undefined;
    const imagen = new URL(foto || "/logo-linkes.bio/logo.png", "https://linkes.bio/").href;

    return {
      title: titulo,
      description: descripcion,
      robots: { index: true, follow: true, googleBot: { "max-image-preview": "large" } },
      alternates: { canonical: url },
      openGraph: { type: "website", title: titulo, description: descripcion, url, siteName: titulo, images: [imagen] },
      twitter: { card: bienvenida ? "summary_large_image" : "summary", title: titulo, description: descripcion, images: [imagen] },
    };
  }

  const catalogo = await getCatalogo(slug);

  if (!catalogo) {
    return {
      title: "Tienda no encontrada",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const slugTienda = catalogo.slug || slug;
  const urlTienda = await canonica(slugTienda) ?? obtenerUrlTienda(host, slugTienda);
  const titulo = `${catalogo.nombre} | Tienda Online`;

  const descripcion =
    `Descubre los productos, precios y novedades de ${catalogo.nombre}. ` +
    "Compra o realiza tu pedido directamente desde su tienda online.";

  return {
    metadataBase: new URL(urlTienda),
    title: titulo,
    description: descripcion,
    alternates: {
      canonical: urlTienda,
    },
    robots: {
      index: true,
      follow: true,
      nocache: false,
      googleBot: {
        index: true,
        follow: true,
        noimageindex: false,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      title: titulo,
      description: descripcion,
      url: urlTienda,
      siteName: catalogo.nombre,
      locale: "es_ES",
      type: "website",
      images: [
        {
          url: catalogo.logoUrl,
          alt: `Logo de ${catalogo.nombre}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: descripcion,
      images: [
        {
          url: catalogo.logoUrl,
          alt: `Logo de ${catalogo.nombre}`,
        },
      ],
    },
  };
}

export default async function TiendaPage({ params, searchParams }: PageProps) {
  const [{ slug }, { qr }, host] = await Promise.all([
    params,
    searchParams,
    obtenerHostActual(),
  ]);

  if (!slug) {
    return <div className="p-10 text-center">Enlace de tienda inválido</div>;
  }

  const pagina = await obtenerPaginaPublicada(slug);
  if (pagina) {
    const plus = await obtenerPerfilPlusPublico(slug);
    const bloques = cargarBloques(pagina);
    const nombre = bloques.find(b => b.tipo === "titulo" && !b.rol && b.texto.trim())?.texto.trim() || pagina.titulo;
    const url = await canonica(slug) ?? obtenerUrlTienda(host, slug);
    return (
      <main className="flex min-h-dvh flex-col bg-white text-gray-900">
        <JsonLd datos={{
          "@context": "https://schema.org", "@type": "WebPage", url, name: nombre,
          ...(esPerfilEnlaces(bloques) && nombre ? {
            mainEntity: { "@type": "Thing", name: nombre, url },
          } : {}),
        }} />
        <BloquesPagina bloques={bloques} plusActivo={plus} slugEstadisticas={slug} />
        {plus && <AudienciaPublica key={slug} slug={slug} tipo="pagina_web" />}
      </main>
    );
  }

  const catalogoDB = await getCatalogo(slug);

  if (!catalogoDB) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-main)] p-6 text-center text-[var(--text-primary)]">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10 text-red-500">
          <svg
            className="h-8 w-8"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        <h1 className="mb-2 text-xl font-bold">Tienda no disponible</h1>

        <p className="max-w-sm text-sm text-[var(--text-secondary)]">
          Esta tienda no existe o la suscripción del comercio no está activa.
        </p>
      </div>
    );
  }

  const [diseno, categorias] = await Promise.all([
    obtenerDisenoPublicado(catalogoDB.id, catalogoDB),
    getCategoriasConProductos(catalogoDB.id),
  ]);

  if (!categorias) {
    return (
      <div className="p-10 text-center">Error al cargar los productos</div>
    );
  }

  // Los datos del negocio vienen de catalogos.
  // El formato y los colores vienen del diseño publicado.
  const catalogo = {
    ...catalogoDB,
    ...diseno.config,
    pais_code: catalogoDB.pais_code ?? "PE",
    logo: catalogoDB.logoUrl,
  };

  await registrarEstadistica(catalogoDB.id, catalogoDB.user_id, Boolean(qr));

  const slugTienda = catalogo.slug || slug;
  const urlTienda = await canonica(slugTienda) ?? obtenerUrlTienda(host, slugTienda);

  // En dominios propios, las rutas parten desde la raíz.
  const rutaBase = usaRutaConSlug(host) ? `/${slugTienda}` : "";

  const schemaOrgJSONLD = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: catalogo.nombre,
    url: urlTienda,
    logo: catalogo.logoUrl,
    sameAs: [
      catalogo.facebook,
      catalogo.instagram,
      catalogo.tiktok,
      catalogo.youtube,
    ].filter((valor) => typeof valor === "string" && /^https?:\/\//i.test(valor)),
    contactPoint: catalogo.whatsapp
      ? {
          "@type": "ContactPoint",
          telephone: catalogo.whatsapp,
          contactType: "customer service",
          availableLanguage: "Spanish",
        }
      : undefined,
    areaServed: catalogo.pais_code,
  };

  const schemaSeguro = JSON.stringify(schemaOrgJSONLD).replace(/</g, "\\u003c");

  return (
    <div
      className="relative min-h-screen w-full transition-colors duration-300"
      style={{
        backgroundColor: catalogo.color_fondo,
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: schemaSeguro,
        }}
      />

      <TiendaLayout
        key={catalogo.id}
        catalogo={catalogo}
        categorias={categorias}
        rutaBase={rutaBase}
        config={diseno.config}
      >
        <TiendaClient
          catalogo={catalogo}
          categorias={categorias}
          plantilla={diseno.plantilla}
          config={diseno.config}
          countryCode={catalogo.pais_code}
          rutaBase={rutaBase}
        />
      </TiendaLayout>
      <AudienciaPublica key={slugTienda} slug={slugTienda} tipo="tienda" />
    </div>
  );
}
