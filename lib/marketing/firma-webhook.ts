import { createHmac, timingSafeEqual } from "node:crypto";
// Esquema de firma estándar de Svix, usado por los webhooks de Resend.
// Verificar los bytes del cuerpo original, nunca JSON reserializado.
export function verificarFirma(raw:string,headers:Headers,secret:string,ahora=Date.now()) {
  const id=headers.get("svix-id"), t=headers.get("svix-timestamp"), firma=headers.get("svix-signature");
  if (!id||id.length>200||!t||!/^\d+$/.test(t)||!firma||firma.length>4096||!secret.startsWith("whsec_")) return false;
  const segundos=Number(t);
  if (!Number.isSafeInteger(segundos)||Math.abs(ahora/1000-segundos)>300) return false;
  try {
    const key=Buffer.from(secret.slice(6),"base64");
    if (key.length<16) return false;
    const esperada=createHmac("sha256",key).update(id+"."+t+"."+raw,"utf8").digest();
    return firma.split(/\s+/).some(par=>{
      const [v,encoded,...extra]=par.split(",");
      if(v!=="v1"||!encoded||extra.length)return false;
      const recibida=Buffer.from(encoded,"base64");
      return recibida.length===esperada.length&&timingSafeEqual(recibida,esperada);
    });
  }catch{return false;}
}
