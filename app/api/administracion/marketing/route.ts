import { createAdminClient } from "@/lib/supabase/admin";
import { administradorMarketing, configurarPrueba, mismoOrigen, json } from "@/lib/marketing/servidor";
import { esUuid, validarContenido, REMITENTE, RESPONDER_A } from "@/lib/marketing/modelo";
import { correoHtml, correoTexto } from "@/lib/marketing/plantilla";

export const runtime = "nodejs";
export const maxDuration = 25;

export async function POST(req: Request) {
  if (!mismoOrigen(req)) return json({error:"No disponible."},404);
  try {
    if (!await administradorMarketing()) return json({error:"No disponible."},404);
    const body = await req.json().catch(()=>null);
    if (!body || typeof body !== "object") return json({error:"Solicitud inválida."},400);
    const db = createAdminClient();
    if (body.accion === "guardar") {
      const contenido = validarContenido(body.contenido);
      if (!contenido || (body.id != null && !esUuid(body.id))) return json({error:"Revisa los campos del borrador."},400);
      const fila = {...contenido, actualizado_el:new Date().toISOString()};
      const query = body.id
        ? db.from("linkes_marketing_borradores").update(fila).eq("id",body.id)
        : db.from("linkes_marketing_borradores").insert(fila);
      const {data,error} = await query.select("id,nombre,asunto,titular,mensaje,boton,segmento,actualizado_el").single();
      if (error || !data) return json({error:"No se pudo guardar. Comprueba la migración."},503);
      return json({borrador:data});
    }

    if (body.accion !== "prueba" || !esUuid(body.id) || body.confirmar !== true)
      return json({error:"Solicitud inválida."},400);
    // No se admite destinatario del navegador, lotes, ni envío a segmentos.
    const config = configurarPrueba();
    if (!config) return json({error:"Configura la clave de marketing y el destinatario de prueba en Vercel."},409);
    const reserva = await db.rpc("linkes_marketing_reservar_prueba_v1",{p_borrador:body.id});
    if (reserva.error) return json({error:"No se pudo reservar la prueba."},503);
    if (reserva.data?.limitado) return json({error:"Máximo 5 pruebas en 24 horas y una cada 15 segundos. Espera antes de volver a probar."},429);
    const id = reserva.data?.id;
    const contenido = validarContenido(reserva.data?.borrador);
    if (!esUuid(id) || !contenido) return json({error:"Borrador no encontrado o inválido."},404);

    let estado: "aceptada"|"rechazada"|"incierta" = "incierta";
    let resendId: string|null = null;
    let codigo: number|null = null;
    try {
      const response = await fetch("https://api.resend.com/emails",{
        method:"POST",
        headers:{"Authorization":"Bearer "+config.key,"Content-Type":"application/json","Idempotency-Key":"linkes-marketing-test/"+id},
        body:JSON.stringify({
          from:REMITENTE, to:[config.email], reply_to:RESPONDER_A,
          subject:"[PRUEBA] "+contenido.asunto, html:correoHtml(contenido), text:correoTexto(contenido),
          tags:[{name:"tipo",value:"prueba_marketing"}],
        }),
        cache:"no-store", signal:AbortSignal.timeout(12000),
      });
      codigo = response.status;
      const payload = await response.json().catch(()=>null);
      if (response.ok && typeof payload?.id === "string") {
        resendId = payload.id;
        estado = "aceptada";
      } else if (response.status >= 400 && response.status < 500 && response.status !== 409 && response.status !== 408) {
        estado = "rechazada";
      }
    } catch { /* fallo de transporte: no sabemos si se aceptó; nunca reintentar automáticamente */ }
    const guardado = await db.from("linkes_marketing_pruebas").update({estado,resend_id:resendId}).eq("id",id);
    if (guardado.error) return json({error:"No se pudo registrar el resultado. Consulta Resend antes de repetir la prueba."},503);
    if (estado === "aceptada") return json({estado, mensaje:"Resend aceptó la prueba. Comprueba recepción y autenticación en el buzón indicado."});
    if (estado === "rechazada") return json({estado,error:`Resend rechazó la prueba (HTTP ${codigo}). Revisa dominio, clave y cuota en Resend.`},502);
    return json({estado,error:"Resultado incierto. Comprueba el historial de Resend antes de repetir; no se ha reintentado."},502);
  } catch {
    return json({error:"No se pudo completar la operación. Revisa la configuración."},503);
  }
}
