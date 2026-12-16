import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { hostPublico } from "@/lib/sitios/seo-publico";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const solicitado = (await headers()).get("host")?.toLowerCase().split(":")[0] ?? "";
  const principal = await hostPublico(solicitado);
  const host = principal && solicitado === "www." + principal ? solicitado : principal;
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    ...(host ? { sitemap: `https://${host}/sitemap.xml` } : {}),
  };
}
