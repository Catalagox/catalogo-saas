import { adminPerfil } from "@/lib/perfil-plus/servidor";

export async function POST(req: Request) {
  if (req.headers.get("origin") !== new URL(req.url).origin) return new Response(null, { status: 403 });
  const body = await req.json().catch(() => null);
  const slug = body?.slug;
  const enlace = body?.enlace ?? null;
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,120}$/.test(slug)
    || (enlace !== null && (typeof enlace !== "string" || enlace.length > 120))) {
    return new Response(null, { status: 400 });
  }
  const { error } = await adminPerfil().rpc("registrar_evento_perfil_plus", { p_slug: slug, p_enlace: enlace });
  return new Response(null, { status: error ? 503 : 204 });
}
