import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req:Request){
 const owner=process.env.LINKES_ADMIN_USER_ID?.trim();
 const host=req.headers.get("host");
 if(!owner||!host||!/^((localhost|127\.0\.0\.1)(:\d+)?|linkes\.bio)$/.test(host)||req.headers.get("origin")!==(host==="linkes.bio"?"https://":"http://")+host)return new Response(null,{status:404});
 const {data:{user},error}=await (await createClient()).auth.getUser();
 if(error||user?.id!==owner)return new Response(null,{status:404});
 const b=await req.json().catch(()=>null);
 if(typeof b?.q!=="string"||typeof b.filtro!=="string"||!Number.isInteger(b.pagina))return new Response(null,{status:400});
 const res=await createAdminClient().rpc("linkes_directorio_v1",{busqueda:b.q.trim().slice(0,120),filtro:b.filtro,pagina:b.pagina});
 if(res.error)return new Response(null,{status:503});
 return Response.json(res.data,{headers:{"Cache-Control":"private, no-store"}});
}
