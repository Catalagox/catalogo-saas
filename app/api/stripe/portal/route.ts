import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { clienteStripePertenece } from "@/lib/stripe/propietario-cliente";

export async function POST() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Inicia sesión para gestionar tu suscripción." },
        { status: 401 },
      );
    }

    const { data: catalogo, error: catalogoError } = await createAdminClient()
      .from("catalogos")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .eq("tipo_sitio", "tienda")
      .maybeSingle();

    if (catalogoError) {
      throw catalogoError;
    }

    if (!catalogo?.stripe_customer_id) {
      return NextResponse.json(
        { error: "Esta cuenta todavía no tiene una suscripción en Stripe." },
        { status: 404 },
      );
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error("Falta STRIPE_SECRET_KEY");
    }

    const stripe = new Stripe(secretKey);
    if (!await clienteStripePertenece(stripe, catalogo.stripe_customer_id, user.id)) {
      return NextResponse.json({ error: "No pudimos verificar el propietario de la facturación. Contacta con soporte." }, { status: 403 });
    }
    const baseUrl =
      process.env.LINKES_APP_URL || "https://linkes.bio";

    const session = await stripe.billingPortal.sessions.create({
      customer: catalogo.stripe_customer_id,
      return_url: `${baseUrl}/suscripcion`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Error al abrir el portal de Stripe:", error);

    return NextResponse.json(
      { error: "No pudimos abrir el portal. Inténtalo nuevamente." },
      { status: 500 },
    );
  }
}