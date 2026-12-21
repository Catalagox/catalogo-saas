import { checkoutGA } from "@/lib/compra-ga";
import Stripe from "stripe";
import { NextResponse } from "next/server";
import { adminPerfil, cuentaPerfil } from "@/lib/perfil-plus/servidor";

export const runtime = "nodejs";

function errorConfiguracion(detalle: string) {
  console.error("Configuración de Perfil Plus:", detalle);
  const error = process.env.NODE_ENV === "development" ? detalle : "La facturación de Perfil Plus necesita revisión. Inténtalo más tarde.";
  return NextResponse.json({ error }, { status: 503 });
}

export async function POST(req: Request) {
  let desbloquear: (() => PromiseLike<unknown>) | undefined;
  try {
    const cuenta = await cuentaPerfil();
    if (!cuenta) return NextResponse.json({ error: "Inicia sesión con una página web." }, { status: 403 });
    const body = await req.json().catch(() => null);
    if (!["mensual", "anual", "portal"].includes(body?.periodo)) {
      return NextResponse.json({ error: "Elige un período válido." }, { status: 400 });
    }
    if (body.periodo !== "portal" && cuenta.activo) {
      return NextResponse.json({ error: "Tu acceso a Perfil Plus sigue activo. Podrás contratar al vencer." }, { status: 409 });
    }
    const clave = process.env.STRIPE_SECRET_KEY;
    if (!clave) return errorConfiguracion("Falta STRIPE_SECRET_KEY en este entorno.");
    const stripe = new Stripe(clave);
    const origen = new URL(process.env.LINKES_APP_URL || "https://linkes.bio");
    if (origen.protocol !== "https:" && origen.hostname !== "localhost" && origen.hostname !== "127.0.0.1") {
      throw new Error("La URL de facturación requiere HTTPS.");
    }
    const volver = new URL("/dashboard/perfil-plus", origen).href;
    const admin = adminPerfil();
    let customer = cuenta.plan?.stripe_customer_id;
    if (body.periodo === "portal") {
      if (!customer) return NextResponse.json({ error: "Todavía no tienes facturación de Perfil Plus." }, { status: 409 });
      const portal = await stripe.billingPortal.sessions.create({ customer, return_url: volver });
      return NextResponse.json({ url: portal.url });
    }

    const anual = body.periodo === "anual";
    const priceId = anual ? process.env.STRIPE_PRICE_ID_PERFIL_PLUS_ANNUAL : process.env.STRIPE_PRICE_ID_PERFIL_PLUS_MONTHLY;
    const variable = anual ? "STRIPE_PRICE_ID_PERFIL_PLUS_ANNUAL" : "STRIPE_PRICE_ID_PERFIL_PLUS_MONTHLY";
    if (!priceId?.startsWith("price_")) return errorConfiguracion(`Revisa ${variable}: debe contener un identificador price_ de Stripe.`);
    let price: Stripe.Price;
    try {
      price = await stripe.prices.retrieve(priceId);
    } catch (error) {
      if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === "resource_missing") {
        return errorConfiguracion(`Stripe no encuentra el precio de ${variable}. Comprueba que pertenezca a la misma cuenta y modo que la clave del servidor.`);
      }
      if (error instanceof Stripe.errors.StripeAuthenticationError) {
        return errorConfiguracion("Stripe rechazó STRIPE_SECRET_KEY. Revisa la clave del entorno.");
      }
      throw error;
    }
    if (!price.active || price.currency !== "usd" || price.unit_amount !== (anual ? 1440 : 200)
      || price.recurring?.interval !== (anual ? "year" : "month") || price.recurring.interval_count !== 1) {
      return errorConfiguracion(anual
        ? "El precio anual en Stripe debe estar activo y ser recurrente de USD 14,40 cada año."
        : "El precio mensual en Stripe debe estar activo y ser recurrente de USD 2 cada mes.");
    }

    if (!customer) {
      customer = (await stripe.customers.create({
        email: cuenta.user.email,
        metadata: { perfilCatalogoId: cuenta.sitio.id },
      }, { idempotencyKey: `perfil-plus-cliente-${cuenta.sitio.id}` })).id;
      const { error } = await admin.from("perfil_plus").upsert({
        catalogo_id: cuenta.sitio.id, stripe_customer_id: customer,
      }, { onConflict: "catalogo_id", ignoreDuplicates: true });
      if (error) throw error;
      // Una cortesía puede haber creado la fila antes del primer pago.
      const { error: vinculo } = await admin.from("perfil_plus")
        .update({ stripe_customer_id: customer }).eq("catalogo_id", cuenta.sitio.id)
        .is("stripe_customer_id", null);
      if (vinculo) throw vinculo;
    }
    const { data: fila, error } = await admin.from("perfil_plus").update({ checkout_en_curso: true })
      .eq("catalogo_id", cuenta.sitio.id).eq("checkout_en_curso", false)
      .select("stripe_customer_id").maybeSingle();
    if (error) throw error;
    if (!fila) return NextResponse.json({ error: "Ya se está abriendo una sesión de pago. Inténtalo nuevamente." }, { status: 409 });
    desbloquear = () => admin.from("perfil_plus").update({ checkout_en_curso: false }).eq("catalogo_id", cuenta.sitio.id);
    customer = fila.stripe_customer_id;
    for await (const sub of stripe.subscriptions.list({ customer, status: "all" })) {
      if (sub.status !== "canceled" && sub.status !== "incomplete_expired") {
        return NextResponse.json({ error: "Ya tienes una suscripción. Puedes revisarla en Gestionar suscripción." }, { status: 409 });
      }
    }
    for await (const sesion of stripe.checkout.sessions.list({ customer, status: "open" })) {
      await stripe.checkout.sessions.expire(sesion.id);
    }
    const metadata = { productoCatalagox: "perfil_plus", perfilCatalogoId: cuenta.sitio.id };
    const sesion = await stripe.checkout.sessions.create({
      customer, mode: "subscription", payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      metadata, subscription_data: { metadata },
      success_url: `${volver}?pago=confirmando`, cancel_url: new URL("/suscripcion/perfil-plus", origen).href,
    });
    if (!sesion.url) throw new Error("Stripe no devolvió la URL.");
    return NextResponse.json({ url: sesion.url, medicion: checkoutGA(sesion, anual ? "perfil_plus_anual" : "perfil_plus_mensual", price.unit_amount!) });
  } catch (error) {
    console.error("Checkout Perfil Plus", error);
    return NextResponse.json({ error: "No pudimos abrir la facturación de Perfil Plus." }, { status: 500 });
  } finally {
    await desbloquear?.();
  }
}
