import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { hostSeo } from "@/lib/sitios/seo";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = hostSeo((await headers()).get("host"));
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    ...(host ? { sitemap: `https://${host}/sitemap.xml` } : {}),
  };
}
