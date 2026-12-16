import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { hostPublico } from "@/lib/sitios/seo-publico";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = await hostPublico((await headers()).get("host"));
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    ...(host ? { sitemap: `https://${host}/sitemap.xml` } : {}),
  };
}
