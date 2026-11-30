import "server-only";
import { createClient } from "@supabase/supabase-js";

export async function bloquearAltaTienda(catalogoId: string, usuarioId: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) throw new Error("Falta la configuración del servidor de pagos.");

  const admin = createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
  const token = crypto.randomUUID();
  const { data, error } = await admin.from("catalogos")
    .update({ bloqueo_alta_tienda: token })
    .eq("id", catalogoId)
    .eq("user_id", usuarioId)
    .eq("tipo_sitio", "tienda")
    .eq("pago_inicial_pendiente", true)
    .is("bloqueo_alta_tienda", null)
    .is("stripe_subscription_id", null)
    .select("stripe_customer_id")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  return {
    admin,
    token,
    customerId: data.stripe_customer_id as string | null,
    async liberar() {
      const { error: errorLiberar } = await admin.from("catalogos")
        .update({ bloqueo_alta_tienda: null })
        .eq("id", catalogoId)
        .eq("user_id", usuarioId)
        .eq("bloqueo_alta_tienda", token);
      if (errorLiberar) console.error("Error liberando operación de alta", errorLiberar.code);
    },
  };
}
