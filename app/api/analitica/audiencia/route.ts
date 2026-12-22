import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { elegirSitio, tipoSitio } from "@/lib/sitios/seleccion";
import { tipoActivoServidor } from "@/lib/sitios/seleccion-servidor";
import { esBot, esTokenDiario, FUENTES, paisAproximado, tipoDispositivo, type Fuente } from "@/lib/analitica/audiencia";

export const runtime = "nodejs";
const headers = {"Cache-Control":"private, no-store"};
const respuesta=(data:unknown,status=200)=>Response.json(data,{status,headers});
const sinContenido=(status=204)=>new Response(null,{status,headers});
async function cuerpoLimitado(req:Request) {
  const reader=req.body?.getReader();
  if(!reader)throw new Error("Sin contenido");
  let longitud=0;
  const decoder=new TextDecoder();
  let texto="";
  try {
    for(;;) {
      const {done,value}=await reader.read();
      if(done)break;
      longitud+=value.byteLength;
      if(longitud>2048){await reader.cancel();throw new Error("Contenido excesivo");}
      texto+=decoder.decode(value,{stream:true});
    }
    texto+=decoder.decode();
    return JSON.parse(texto);
  } finally {reader.releaseLock();}
}


export async function POST(req: Request) {
  try {
    if(req.headers.get("origin")!==new URL(req.url).origin || req.headers.get("sec-fetch-site")==="cross-site") return sinContenido(403);
    if(req.headers.get("dnt")==="1"||req.headers.get("sec-gpc")==="1") return sinContenido();
    const agente=req.headers.get("user-agent")??"";
    if(esBot(agente)) return sinContenido();
    if(Number(req.headers.get("content-length")??0)>2048 || !req.headers.get("content-type")?.startsWith("application/json")) return sinContenido(400);
    const b=await cuerpoLimitado(req);
    const tipo=tipoSitio(b?.tipo);
    if(b?.consentimiento!==true || !tipo || typeof b.slug!=="string" || !/^[a-z0-9-]{1,120}$/.test(b.slug)
      || !esTokenDiario(b.token) || !FUENTES.includes(b.fuente as Fuente)) return sinContenido(400);
    const dia=new Date().toISOString().slice(0,10);
    // Token aleatorio de corta duración, nunca una huella de IP/dispositivo.
    const huella=createHash("sha256").update(b.slug+"|"+dia+"|"+b.token.toLowerCase()).digest("hex");
    const pais=process.env.VERCEL==="1"?paisAproximado(req.headers.get("x-vercel-ip-country")):"XX";
    const {error}=await createAdminClient().rpc("linkes_registrar_audiencia",{
      p_slug:b.slug,p_tipo:tipo,p_huella:huella,p_pais:pais,p_dispositivo:tipoDispositivo(agente),p_fuente:b.fuente,
    });
    return sinContenido(error?503:204);
  } catch {return sinContenido(400);}
}

export async function GET(req: Request) {
  try {
    const db=await createClient();
    const {data:{user},error}=await db.auth.getUser();
    if(error||!user)return respuesta({mensaje:"Inicia sesión."},401);
    const dias=Number(new URL(req.url).searchParams.get("dias")??30);
    if(![7,30,90].includes(dias))return respuesta({mensaje:"Período inválido."},400);
    const {data:sitios,error:e}=await db.from("catalogos").select("id,tipo_sitio,pago_inicial_pendiente").eq("user_id",user.id);
    if(e)throw e;
    const sitio=elegirSitio(sitios,await tipoActivoServidor());
    if(!sitio)return respuesta({mensaje:"Sin sitio."},404);
    const {data,error:fallo}=await db.rpc("linkes_resumen_audiencia",{p_catalogo:sitio.id,p_dias:dias});
    if(fallo)throw fallo;
    if(!data)return respuesta({mensaje:"Audiencia disponible con plan activo o cortesía."},403);
    return respuesta(data);
  } catch {return respuesta({mensaje:"No pudimos cargar los datos de audiencia."},503);}
}
