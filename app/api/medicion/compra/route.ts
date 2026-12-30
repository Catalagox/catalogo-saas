import Stripe from "stripe";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { articulo } from "@/lib/compra-ga";
import { permisoMedicion } from "@/lib/medicion/consentimiento";

const headers = {"Cache-Control":"private, no-store"};
const vacio = () => new Response(null, {status:204, headers});

// Solo lectura. No modifica el acceso ni reemplaza la confirmación por webhook.
export async function POST(req: Request) {
  if (req.headers.get("origin") !== "https://linkes.bio" ||
      req.headers.get("host") !== "linkes.bio" ||
      !permisoMedicion(req.headers.get("cookie") || "")) return vacio();
  try {
    const { sesion } = await req.json();
    if (typeof sesion !== "string" || !/^cs_live_[a-zA-Z0-9]{10,200}$/.test(sesion)) return vacio();
    const clave = process.env.STRIPE_SECRET_KEY;
    if (!clave) return vacio();
    const db = await createClient();
    const {data:{user}} = await db.auth.getUser();
    if (!user || user.id === process.env.LINKES_ADMIN_USER_ID?.trim()) return vacio();
    const stripe = new Stripe(clave, {maxNetworkRetries: 0, timeout: 5000});
    const s = await stripe.checkout.sessions.retrieve(sesion, {expand:["line_items"]});
    if (!s.livemode || s.mode !== "subscription" || s.currency !== "usd" ||
        s.status === "expired" || s.created < Date.now()/1000 - 86400) return vacio();
    if (s.status !== "complete" || s.payment_status === "unpaid") {
      return new Response(null, {status:202,headers});
    }
    if (s.payment_status !== "paid" || !s.amount_total) return vacio();

    const lineas = s.line_items;
    const linea = lineas?.data[0];
    if (!linea || lineas?.has_more || lineas?.data.length !== 1 || linea.quantity !== 1) return vacio();
    let plan = "";
    if (s.metadata?.productoCatalagox === "perfil_plus") {
      const {data, error} = await db.from("catalogos").select("id")
        .eq("user_id",user.id).eq("tipo_sitio","pagina_web").maybeSingle();
      if (error || !data || data.id !== s.metadata.perfilCatalogoId) return vacio();
      const {data:plus,error:fallo} = await db.from("perfil_plus_acceso")
        .select("stripe_customer_id").eq("catalogo_id",data.id).maybeSingle();
      if (fallo || !plus?.stripe_customer_id || plus.stripe_customer_id !== s.customer) return vacio();
      const intervalo = linea.price?.recurring?.interval;
      if (intervalo !== "year" && intervalo !== "month") return vacio();
      plan = intervalo === "year" ? "perfil_plus_anual" : "perfil_plus_mensual";
    } else {
      if (s.metadata?.supabaseUserId !== user.id) return vacio();
      plan = s.metadata?.planKey || (s.metadata?.planType === "annual" ? "pro_annual" :
        s.metadata?.planType === "monthly" ? "pro_monthly" : "");
    }
    const compra = articulo(plan, linea.amount_total - (linea.amount_tax || 0));
    if (!compra) return vacio();
    const transaccion = createHash("sha256").update(s.id).digest("hex").slice(0,32);
    return Response.json({plan,centavos:linea.amount_total - (linea.amount_tax || 0),transaccion},{headers});
  } catch {
    return new Response(null, {status:503,headers});
  }
}
