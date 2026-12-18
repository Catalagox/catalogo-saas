import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { secciones } from "@/lib/secciones";

export async function POST(req:Request){
 if(req.headers.get("origin")!=="https://linkes.bio" || req.headers.get("host")!=="linkes.bio")return new Response(null,{status:403});
 const b=await req.json().catch(()=>null);
 if(!b || (b.seccion!==null&&!Object.values(secciones).includes(b.seccion)))return new Response(null,{status:400});
 const {data:{user},error}=await (await createClient()).auth.getUser();
 if(error||!user||user.id!==b.cuenta)return new Response(null,{status:403});
 const tabla=createAdminClient().from("linkes_presencia");
 const res=b.seccion===null?await tabla.delete().eq("cuenta",user.id):
 await tabla.upsert({cuenta:user.id,seccion:b.seccion,momento:new Date().toISOString()});
 return new Response(null,{status:res.error?503:204});
}
