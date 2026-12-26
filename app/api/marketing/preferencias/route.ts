import { createAdminClient } from "@/lib/supabase/admin";
import { usuarioMarketing, mismoOrigen, json } from "@/lib/marketing/servidor";

export async function POST(req: Request) {
  if (!mismoOrigen(req)) return json({error:"No disponible."},404);
  try {
    const user = await usuarioMarketing();
    if (!user?.email || !user.email_confirmed_at) return json({error:"Inicia sesión con tu correo verificado."},401);
    const body = await req.json().catch(()=>null);
    if (typeof body?.acepta !== "boolean") return json({error:"Elige una preferencia."},400);
    const r = await createAdminClient().rpc("linkes_marketing_preferencia_v1",{p_user_id:user.id,p_acepta:body.acepta});
    if (r.error || typeof r.data !== "boolean") return json({error:"No pudimos guardar tu preferencia."},503);
    return json({acepta:r.data});
  } catch {
    return json({error:"No pudimos guardar tu preferencia."},503);
  }
}
