import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  hoyAR,
  rangoValido,
  sumarDias,
  type Cobros,
} from "@/lib/metricas-panel";

const headers = { "Cache-Control": "private, no-store" };
const fallo = (status: number) => new Response(null, { status, headers });
export async function POST(req: Request) {
  const host = req.headers.get("host");
  const owner = process.env.LINKES_ADMIN_USER_ID?.trim();
  if (
    !owner ||
    !host ||
    !/^((localhost|127\.0\.0\.1)(:\d+)?|linkes\.bio)$/.test(host) ||
    req.headers.get("origin") !==
      (host === "linkes.bio" ? "https://" : "http://") + host
  )
    return fallo(404);
  try {
    const {
      data: { user },
      error,
    } = await (await createClient()).auth.getUser();
    if (error || user?.id !== owner) return fallo(404);
    const b = await req.json().catch(() => null);
    if (!b || !rangoValido(b.desde, b.hasta, hoyAR())) return fallo(400);
    const db = createAdminClient();
    if (b.tipo === "analisis") {
      const r = await db.rpc("linkes_analisis_v1", {
        desde: b.desde,
        hasta: b.hasta,
      });
      if (r.error || !r.data) return fallo(503);
      return Response.json(r.data, { headers });
    }
    if (b.tipo !== "cobros") return fallo(400);
    const clave = process.env.STRIPE_SECRET_KEY;
    if (!clave || !/^(sk|rk)_live_/.test(clave)) return fallo(409);
    const r = await db.rpc("linkes_clientes_cobros_v1");
    if (r.error || !Array.isArray(r.data)) return fallo(503);
    const ids = new Set<string>(r.data);
    const stripe = new Stripe(clave, { timeout: 6000, maxNetworkRetries: 0 });
    const instante = (s: string) => Date.parse(s + "T00:00:00-03:00") / 1000;
    const total: Cobros = {
      bruto: 0,
      reintegrado: 0,
      cantidad: 0,
      disputados: 0,
    };
    let filas = 0;
    for await (const c of stripe.charges.list({
      limit: 100,
      created: { gte: instante(b.desde), lt: instante(sumarDias(b.hasta, 1)) },
    })) {
      if (++filas > 2000) return fallo(413);
      const cliente =
        typeof c.customer === "string" ? c.customer : c.customer?.id;
      if (
        !cliente ||
        !ids.has(cliente) ||
        !c.livemode ||
        !c.paid ||
        !c.captured ||
        c.status !== "succeeded" ||
        c.currency !== "usd"
      )
        continue;
      total.bruto += c.amount_captured;
      total.reintegrado += c.amount_refunded;
      total.cantidad++;
      if (c.disputed) total.disputados++;
    }
    return Response.json(total, { headers });
  } catch {
    return fallo(503);
  }
}
