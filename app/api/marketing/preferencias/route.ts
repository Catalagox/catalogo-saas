import { createAdminClient } from "@/lib/supabase/admin";
import { usuarioMarketing, hostMarketing, mismoOrigen, json } from "@/lib/marketing/servidor";

import { faltaDecision } from "@/lib/marketing/preferencia-visible";
import { esUuid } from "@/lib/marketing/modelo";

export async function GET(req: Request) {
  if (!hostMarketing(req.headers.get("host"))) return json({error:"No disponible."},404);
  try {
    const user=await usuarioMarketing();
    if (!user?.email || !user.email_confirmed_at) return json({pendiente:false});
    const r=await createAdminClient().from("linkes_marketing_preferencias")
      .select("email,acepta,version_texto").eq("user_id",user.id).maybeSingle();
    if(r.error) return json({error:"No se pudo consultar la preferencia."},503);
    return faltaDecision(r.data,user.email) ? json({pendiente:true,cuenta:user.id}) : json({pendiente:false});
  } catch {return json({error:"No se pudo consultar la preferencia."},503);}
}

export async function POST(req: Request) {
  if (!mismoOrigen(req)) return json({error:"No disponible."},404);
  try {
    const user = await usuarioMarketing();
    if (!user?.email || !user.email_confirmed_at) return json({error:"Inicia sesión con tu correo verificado."},401);
    const body = await req.json().catch(()=>null);
    if (typeof body?.acepta !== "boolean") return json({error:"Elige una preferencia."},400);
    // Las pantallas de entrada vinculan la elección a la cuenta consultada.
    if(body.cuenta !== undefined && (!esUuid(body.cuenta) || body.cuenta !== user.id))
      return json({error:"La sesión cambió. Vuelve a abrir las preferencias."},409);
    const r = await createAdminClient().rpc("linkes_marketing_preferencia_v1",{p_user_id:user.id,p_acepta:body.acepta});
    if (r.error || typeof r.data !== "boolean") return json({error:"No pudimos guardar tu preferencia."},503);
    return json({acepta:r.data});
  } catch {
    return json({error:"No pudimos guardar tu preferencia."},503);
  }
}
