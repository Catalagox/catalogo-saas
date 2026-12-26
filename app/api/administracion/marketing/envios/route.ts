import { createAdminClient } from "@/lib/supabase/admin";
import { administradorMarketing, mismoOrigen, json } from "@/lib/marketing/servidor";
import { estadoEnvioReal, BAJA_URL } from "@/lib/marketing/campanas";
import { esUuid, validarContenido, REMITENTE, RESPONDER_A } from "@/lib/marketing/modelo";
import { correoHtml, correoTexto } from "@/lib/marketing/plantilla";
export const runtime="nodejs";
export const maxDuration=40;
const mensaje:Record<string,string>={
 existente:"Este borrador ya tiene una campaña preparada.",borrador:"Borrador no encontrado.",
 prueba:"Guarda y envía una prueba de esta versión del borrador antes de preparar la campaña.",
 sin_destinatarios:"No hay candidatos con consentimiento y revisión de pago vigente.",
 limite:"Se alcanzó el límite de intentos de marketing de las últimas 24 horas.",
 ocupado:"Ya hay un envío en proceso. No repitas el intento.",
 webhook:"Falta una entrega de prueba confirmada por el webhook.",
 pausada:"La campaña no está activa.",
};
export async function POST(req:Request){
 if(!mismoOrigen(req))return json({error:"No disponible"},404);
 try{
  if(!await administradorMarketing())return json({error:"No disponible"},404);
  const b=await req.json().catch(()=>null);
  if(!b||typeof b!=="object")return json({error:"Solicitud inválida"},400);
  const db=createAdminClient();
  if(b.accion==="revisar"&&esUuid(b.user_id)&&b.confirmar===true&&["sin_pago_encontrado","excluir"].includes(b.decision)){
   const r=await db.rpc("linkes_marketing_revisar_v2",{p_user:b.user_id,p_decision:b.decision});
   return r.error||r.data!==true?json({error:"No se pudo registrar la revisión. El candidato puede haber cambiado."},409):json({ok:true});
  }
  if(b.accion==="preparar"&&esUuid(b.id)&&b.confirmar===true){
   const r=await db.rpc("linkes_marketing_crear_campana_v2",{p_borrador:b.id});
   if(r.error)return json({error:"No se pudo preparar la campaña."},503);
   if(r.data?.error)return json({error:mensaje[r.data.error]||"No disponible."},409);
   return json({ok:true,id:r.data.id,cantidad:r.data.cantidad});
  }
  const config=estadoEnvioReal();
  if(b.accion==="estado"&&esUuid(b.id)&&b.confirmar===true&&["activa","pausada","cancelada"].includes(b.estado)){
   if(b.estado==="activa"&&(!config.habilitado||!config.secreto||!config.config||!config.limite))return json({error:"Envíos reales deshabilitados en Vercel."},409);
   const r=await db.rpc("linkes_marketing_estado_v2",{p_campana:b.id,p_estado:b.estado,p_huella:config.huella});
   return r.error||r.data!==true?json({error:"No se puede cambiar el estado. Revisa las incidencias y la configuración."},409):json({ok:true});
  }
  if(b.accion!=="enviar"||!esUuid(b.id)||b.confirmar!==true)return json({error:"Solicitud inválida"},400);
  if(!config.habilitado||!config.secreto||!config.config||!config.limite)return json({error:"Envíos reales deshabilitados en Vercel."},409);
  let aceptadas=0;
  // Hasta 3 intentos manuales, secuenciales. Nunca reintentar un error incierto.
  for(let i=0;i<3;i++){
   const r=await db.rpc("linkes_marketing_reservar_envio_v2",{p_campana:b.id,p_limite:config.limite,p_huella:config.huella});
   if(r.error)return json({error:"No se pudo reservar el envío. Revisa el historial.",aceptadas},503);
   if(r.data?.fin)return json({ok:true,aceptadas,fin:true});
   if(r.data?.error)return json({error:mensaje[r.data.error]||"No disponible.",aceptadas},409);
   const e=r.data;
   const contenido=validarContenido(e?.contenido);
   if(!esUuid(e?.id)||!esUuid(e?.token)||typeof e?.email!=="string"||!contenido)return json({error:"Reserva inválida. Revisa el historial.",aceptadas},503);
   let estado:"aceptada"|"rechazada"|"incierta"="incierta", proveedor:string|null=null;
   try{
    const baja=BAJA_URL+e.token;
    const respuesta=await fetch("https://api.resend.com/emails",{
      method:"POST",cache:"no-store",signal:AbortSignal.timeout(8500),
      headers:{"Authorization":"Bearer "+config.config.key,"Content-Type":"application/json","Idempotency-Key":"linkes-marketing-campaign/"+e.id},
      body:JSON.stringify({from:REMITENTE,to:[e.email],reply_to:RESPONDER_A,subject:contenido.asunto,
        html:correoHtml(contenido,false,baja),text:correoTexto(contenido,baja),
        headers:{"List-Unsubscribe":"<"+baja+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"},
        tags:[{name:"tipo",value:"campana_marketing"},{name:"envio",value:e.id}]}),
    });
    const d=await respuesta.json().catch(()=>null);
    if(respuesta.ok&&typeof d?.id==="string"){estado="aceptada";proveedor=d.id;}
    else if(respuesta.status>=400&&respuesta.status<500&&![408,409].includes(respuesta.status))estado="rechazada";
   }catch{/* no se sabe si Resend aceptó; no repetir */}
   const fin=await db.rpc("linkes_marketing_resultado_v2",{p_envio:e.id,p_estado:estado,p_resend_id:proveedor});
   if(fin.error||fin.data!==true)return json({error:"No se pudo registrar el resultado. No repitas el envío; revisa Resend.",aceptadas},503);
   if(estado!=="aceptada")return json({error:"Envío pausado por una respuesta rechazada o incierta. Revisa Resend.",aceptadas},502);
   aceptadas++;
   if(i<2)await new Promise(resolve=>setTimeout(resolve,650));
  }
  return json({ok:true,aceptadas,fin:false});
 }catch{return json({error:"No se pudo completar la operación. No repitas un envío incierto."},503);}
}
