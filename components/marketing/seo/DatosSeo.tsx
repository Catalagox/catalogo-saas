const base = "https://linkes.bio";
const marca = { "@id": base + "/#organizacion" };
const sitio = { "@id": base + "/#sitio" };

export function JsonLd({ datos }: { datos: object }) {
  return <script type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\\u003c") }} />;
}

export function MarcaSeo() {
  return <JsonLd datos={{
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", ...marca, name: "Linkes.bio", url: base + "/",
        logo: base + "/logo-linkes.bio/android-chrome-512x512.png" },
      { "@type": "WebSite", ...sitio, name: "Linkes.bio", url: base + "/",
        publisher: marca, inLanguage: "es" },
    ],
  }} />;
}

export function PaginaSeo({ ruta, nombre }: { ruta: string; nombre: string }) {
  const url = base + ruta;
  return <JsonLd datos={{
    "@context": "https://schema.org", "@type": "WebPage",
    url, name: nombre, inLanguage: "es", isPartOf: sitio,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: base + "/" },
        { "@type": "ListItem", position: 2, name: nombre, item: url },
      ],
    },
  }} />;
}
