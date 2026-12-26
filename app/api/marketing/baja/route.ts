import { createAdminClient } from "@/lib/supabase/admin";
import { hostMarketing } from "@/lib/marketing/servidor";
import { esUuid } from "@/lib/marketing/modelo";
export const runtime="nodejs";
const headers={
  "Content-Type":"text/html; charset=utf-8",
  "Cache-Control":"private, no-store",
  "Referrer-Policy":"no-referrer",
  "X-Robots-Tag":"noindex, nofollow",
  "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};
function pagina(titulo:string,texto:string,form=""){
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo} · Linkes.bio</title></head><body style="margin:0;background:#0c110e;color:#fff;font-family:Arial,sans-serif"><main style="max-width:550px;margin:48px auto;padding:28px;background:#151c17;border:1px solid #34433b;border-radius:12px"><p style="color:#1ed760;font-weight:bold">Linkes.bio</p><h1>${titulo}</h1><p style="line-height:1.6;color:#d5ded8">${texto}</p>${form}<p style="font-size:13px;color:#b4c3b8">Esto no modifica tus correos de seguridad ni tu cuenta.</p><a style="color:#1ed760" href="https://linkes.bio">Volver a Linkes.bio</a></main></body></html>`;
}
const respuesta=(titulo:string,texto:string,status=200,form="")=>new Response(pagina(titulo,texto,form),{status,headers});
function token(req:Request){return new URL(req.url).searchParams.get("token");}
export async function GET(req:Request){
 const t=token(req);
 if(!hostMarketing(req.headers.get("host"))||!esUuid(t))return respuesta("Enlace inválido","Consulta las preferencias de correo desde tu cuenta.",404);
 // Los escáneres de enlaces pueden solicitar GET. No cambiar nada hasta POST.
 return respuesta("Cancelar publicidad","Pulsa el botón para dejar de recibir novedades y ofertas de Linkes.bio.",200,
 `<form method="POST" action="/api/marketing/baja?token=${t}"><input type="hidden" name="List-Unsubscribe" value="One-Click"><button style="padding:14px 20px;border:0;border-radius:8px;background:#1ed760;color:#08160d;font-weight:bold;cursor:pointer" type="submit">Confirmar baja de publicidad</button></form>`);
}
export async function POST(req:Request){
 const t=token(req);
 if(!hostMarketing(req.headers.get("host"))||!esUuid(t))return respuesta("Enlace inválido","Consulta las preferencias de correo desde tu cuenta.",404);
 try{
  const form=await req.formData().catch(()=>null);
  if(form?.get("List-Unsubscribe")!=="One-Click")return respuesta("Solicitud inválida","Abre el enlace del correo para confirmar la baja.",400);
  const r=await createAdminClient().rpc("linkes_marketing_baja_v2",{p_token:t});
  if(r.error)return respuesta("No pudimos completar la baja","Intenta nuevamente o escribe a contacto@linkes.bio.",503);
  if(r.data!==true)return respuesta("Enlace inválido o vencido","Consulta las preferencias de correo desde tu cuenta.",404);
  return respuesta("Baja confirmada","Tu dirección ya no recibirá comunicaciones publicitarias de Linkes.bio.");
 }catch{return respuesta("No pudimos completar la baja","Intenta nuevamente o escribe a contacto@linkes.bio.",503);}
}
