
import type { Metadata } from "next";

const SITE_URL = "https://linkes.bio";
const SITE_NAME = "Linkes.bio";
const DEFAULT_IMAGE = "/logo-linkes.bio/linkes-social-v1.jpg";

interface MetadataOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
  imageAlt?: string;
  imageDimensions?: { width: number; height: number };
  index?: boolean;
}

export function createPageMetadata({
  title,
  description,
  path,
  keywords = [],
  image = DEFAULT_IMAGE,
  imageAlt = "Linkes.bio - Plataforma para crear páginas web para negocios",
  imageDimensions = { width: 1200, height: 630 },
  index = true,
}: MetadataOptions): Metadata {
  const url = new URL(path, SITE_URL).toString();

  return {
    metadataBase: new URL(SITE_URL),

    title,
    description,

    keywords: ["Linkes.bio", "crear página web", "crear tienda online", "catálogo digital", "menú digital", ...keywords],

    authors: [{ name: SITE_NAME }],
    creator: SITE_NAME,
    publisher: SITE_NAME,

    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },

    alternates: {
      canonical: url,
    },

    robots: {
      index,
      follow: true,
      googleBot: {
        index,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },

    openGraph: {
      type: "website",
      locale: "es_AR",
      url,
      siteName: SITE_NAME,
      title,
      description,
      images: [
        {
          url: image,
          ...imageDimensions,
          alt: imageAlt,
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
