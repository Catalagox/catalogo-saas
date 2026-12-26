import { createAdminClient } from "@/lib/supabase/admin";
import { hostMarketing, json } from "@/lib/marketing/servidor";
import { estadoEnvioReal } from "@/lib/marketing/campanas";
import { verificarFirma } from "@/lib/marketing/firma-webhook";
import { esUuid, REMITENTE } from "@/lib/marketing/modelo";

export const runtime="nodejs";
const eventos=new Set(["email.sent","email.delivered","email.bounced","email.complained","email.failed","email.suppressed"]);
export async function POST(req:Request) {
  if(!hostMarketing(req.headers.get("host"))) return json({error:"No disponible"},404);
  const {secreto,huella}=estadoEnvioReal();
  if(!secreto)return json({error:"Webhook no configurado"},503);
  try {
    const raw=await req.text();
    if(raw.length>65536||!verificarFirma(raw,req.headers,secreto))return json({error:"Firma inválida"},401);
    const e=JSON.parse(raw);
    const d=e?.data;
    if(!eventos.has(e?.type)||typeof d?.from!=="string")return json({ok:true});
    // Aceptar tanto el formato con nombre como el correo simple; nunca procesar auth.linkes.bio.
    const from=d.from.trim().toLowerCase();
    if(from!==REMITENTE.toLowerCase()&&from!=="novedades@marketing.linkes.bio")return json({ok:true});
    const tags=d.tags;
    if(!tags||typeof tags!=="object")return json({ok:true});
    const prueba=tags.tipo==="prueba_marketing";
    const campana=tags.tipo==="campana_marketing"&&esUuid(tags.envio);
    if(!prueba&&!campana)return json({ok:true});
    if(typeof d.email_id!=="string"||!Array.isArray(d.to)||d.to.length!==1||typeof d.to[0]!=="string")return json({error:"Evento inválido"},400);
    const r=await createAdminClient().rpc("linkes_marketing_evento_v2",{
      p_evento:req.headers.get("svix-id"),p_tipo:e.type,p_resend_id:d.email_id,
      p_email:d.to[0],p_envio:campana?tags.envio:null,p_prueba:prueba,p_huella:huella,
    });
    // Si llegó antes de registrar una prueba, Resend puede repetir el evento más tarde.
    if(r.error||r.data!==true)return json({error:"Evento aún no asociado"},503);
    return json({ok:true});
  }catch{return json({error:"No se pudo procesar el evento"},503);}
}
