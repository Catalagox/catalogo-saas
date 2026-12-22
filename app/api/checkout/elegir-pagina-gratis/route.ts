import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { clienteStripePertenece } from "@/lib/stripe/propietario-cliente";
import { bloquearAltaTienda } from "@/lib/stripe/bloqueo-alta-tienda";

export const runtime = "nodejs";

const pagoDetectado = () => NextResponse.json(
  { error: "Hay un pago o una suscripción en curso. Revisa tu facturación antes de cambiar el tipo de sitio." },
  { status: 409 },
);

export async function POST(request: Request) {
  const origen = request.headers.get("origin");
  if (origen !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403 });
  }

  let bloqueo: Awaited<ReturnType<typeof bloquearAltaTienda>> = null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Inicia sesión de nuevo." }, { status: 401 });

    const { data: sitios, error } = await supabase.from("catalogos")
      .select("id, tipo_sitio, pago_inicial_pendiente")
      .eq("user_id", user.id);
    if (error) throw error;
    const perfil = sitios?.find(s=>s.tipo_sitio==="pagina_web");
    const sitio = sitios?.find(s=>s.tipo_sitio==="tienda");
    if (perfil && !sitio) return NextResponse.json({ ok: true });
    if (perfil && sitio) return NextResponse.json({ error: "Tu perfil ya existe. Administra ambos sitios desde Mis sitios." }, { status: 409 });
    const permiso = await supabase.rpc("linkes_multisitio_activo");
    if (!permiso.error && permiso.data === true) return NextResponse.json({ error: "Crea un perfil independiente desde Mis sitios." }, { status: 409 });
    if (!sitio?.pago_inicial_pendiente) return pagoDetectado();

    bloqueo = await bloquearAltaTienda(sitio.id, user.id);
    if (!bloqueo) return NextResponse.json(
      { error: "Hay otra operación de pago en curso. Espera un momento y vuelve a intentarlo." },
      { status: 409 },
    );

    if (bloqueo.customerId) {
      const clave = process.env.STRIPE_SECRET_KEY;
      if (!clave) throw new Error("Stripe no está configurado.");
      const stripe = new Stripe(clave);
      const customer = bloqueo.customerId;
      if (!await clienteStripePertenece(stripe, customer, user.id)) return pagoDetectado();

      for await (const sesion of stripe.checkout.sessions.list({ customer, status: "open", limit: 100 })) {
        if (sesion.mode !== "subscription") continue;
        if (sesion.metadata?.supabaseUserId !== user.id) return pagoDetectado();
        try {
          await stripe.checkout.sessions.expire(sesion.id);
        } catch (error) {
          const actual = await stripe.checkout.sessions.retrieve(sesion.id);
          if (actual.status === "complete") return pagoDetectado();
          if (actual.status !== "expired") throw error;
        }
      }

      for await (const sesion of stripe.checkout.sessions.list({ customer, status: "complete", limit: 100 })) {
        if (sesion.mode === "subscription") return pagoDetectado();
      }

      for await (const suscripcion of stripe.subscriptions.list({ customer, status: "all", limit: 100 })) {
        if (suscripcion.status !== "canceled" && suscripcion.status !== "incomplete_expired") return pagoDetectado();
      }
    }

    const { data: actualizado, error: errorCambio } = await bloqueo.admin.from("catalogos")
      .update({
        tipo_sitio: "pagina_web",
        pago_inicial_pendiente: false,
        bloqueo_alta_tienda: null,
        suscripcion_activa: false,
        plan_vence_el: null,
      })
      .eq("id", sitio.id).eq("user_id", user.id)
      .eq("tipo_sitio", "tienda").eq("pago_inicial_pendiente", true)
      .is("stripe_subscription_id", null).eq("bloqueo_alta_tienda", bloqueo.token)
      .select("id").maybeSingle();
    if (errorCambio) throw errorCambio;
    if (!actualizado) return pagoDetectado();

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error al cambiar el alta a página gratuita", error);
    return NextResponse.json({ error: "No pudimos confirmar el estado del pago. Inténtalo de nuevo." }, { status: 500 });
  } finally {
    await bloqueo?.liberar();
  }
}
