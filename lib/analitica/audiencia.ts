export const FUENTES = ["qr","instagram","facebook","tiktok","whatsapp","youtube","google","bing","linkedin","x","interno","otros","directo"] as const;
export type Fuente = typeof FUENTES[number];
export type Dispositivo = "movil" | "tablet" | "ordenador" | "desconocido";
export type Dimension = { clave:string; total:number };
export type Audiencia = {
  desde:string|null; visitas:number; navegadores:number; qr:number;
  paises:Dimension[]; dispositivos:Dimension[]; fuentes:Dimension[]; horas:{hora:number;total:number}[];
};

export function tipoDispositivo(agente:string):Dispositivo {
  if(/ipad|tablet|kindle|silk|android(?!.*mobile)/i.test(agente)) return "tablet";
  if(/iphone|ipod|android|mobile|windows phone/i.test(agente)) return "movil";
  if(/windows nt|macintosh|linux|cros/i.test(agente)) return "ordenador";
  return "desconocido";
}
export const esBot = (agente:string) => !agente || /bot\b|spider|crawler|headless|lighthouse|preview|facebookexternalhit|curl\/|wget\/|python-requests|slurp|monitoring/i.test(agente);
export const paisAproximado = (pais:string|null) => /^[A-Z]{2}$/.test(pais??"") ? pais as string : "XX";
export function fuenteDeVisita(referencia:string,origen:string,qr:boolean):Fuente {
  if(qr) return "qr";
  if(!referencia) return "directo";
  try {
    const ref=new URL(referencia);
    if(!["http:","https:"].includes(ref.protocol)) return "otros";
    const h=ref.hostname.toLowerCase().replace(/\.$/,"");
    const es=(...dominios:string[])=>dominios.some(d=>h===d||h.endsWith("."+d));
    if(ref.origin===origen||es("linkes.bio","catalagox.com")) return "interno";
    if(es("instagram.com")) return "instagram";
    if(es("facebook.com","fb.com","fb.me","messenger.com")) return "facebook";
    if(es("tiktok.com")) return "tiktok";
    if(es("whatsapp.com","wa.me")) return "whatsapp";
    if(es("youtube.com","youtu.be")) return "youtube";
    if(/(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(h)) return "google";
    if(es("bing.com")) return "bing";
    if(es("linkedin.com","lnkd.in")) return "linkedin";
    if(es("x.com","twitter.com","t.co")) return "x";
    return "otros";
  } catch {return "otros";}
}
export const urlQrMarcada=(valor:string|null)=>valor==="1";
export const esTokenDiario=(valor:unknown):valor is string => typeof valor==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(valor);
export const nombreFuente:Record<Fuente,string> = {qr:"Código QR",instagram:"Instagram",facebook:"Facebook",tiktok:"TikTok",whatsapp:"WhatsApp",youtube:"YouTube",google:"Google",bing:"Bing",linkedin:"LinkedIn",x:"X / Twitter",interno:"Linkes / interno",otros:"Otros sitios",directo:"Directo / sin referencia"};
export const nombreDispositivo:Record<Dispositivo,string> = {movil:"Móvil",tablet:"Tablet",ordenador:"Computadora",desconocido:"Sin determinar"};
export function nombrePais(codigo:string) {
  if(codigo==="XX"||codigo==="ZZ")return "Sin determinar";
  try { return new Intl.DisplayNames(["es"],{type:"region"}).of(codigo) ?? codigo; } catch {return codigo;}
}
