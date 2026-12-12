import "server-only";
import { createClient as crearAdmin } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export function adminPerfil() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) throw new Error("Falta configurar Supabase.");
  return crearAdmin(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function sitioPaginaDeSesion() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: sitio, error } = await supabase.from("catalogos").select("id")
    .eq("user_id", user.id).eq("tipo_sitio", "pagina_web").maybeSingle();
  if (error) throw error;
  if (!sitio) return null;
  return { supabase, user, sitio };
}

export async function cuentaPerfil() {
  const cuenta = await sitioPaginaDeSesion();
  if (!cuenta) return null;
  const { supabase, sitio } = cuenta;
  const { data: plan, error: errorPlan } = await supabase.from("perfil_plus_acceso")
    .select("stripe_customer_id, vence_el").eq("catalogo_id", sitio.id).maybeSingle();
  if (errorPlan) throw errorPlan;
  return { ...cuenta, plan, activo: Boolean(plan?.vence_el && Date.parse(plan.vence_el) > Date.now()) };
}
