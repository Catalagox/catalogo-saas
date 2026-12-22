// Configuración local del diseño, no modifica la dirección pública.
export type EstiloQR = { color:string; fondo:string; tarjeta:boolean; texto:string };
export const QR_INICIAL:EstiloQR = {color:"#10291c",fondo:"#ffffff",tarjeta:false,texto:"Escanéame"};
const hex=/^#[0-9a-f]{6}$/i;
export function normalizarEstiloQR(valor:unknown):EstiloQR{
  const v=valor && typeof valor==="object" ? valor as Partial<EstiloQR> : {};
  return {
    color:typeof v.color==="string"&&hex.test(v.color)?v.color.toLowerCase():QR_INICIAL.color,
    fondo:typeof v.fondo==="string"&&hex.test(v.fondo)?v.fondo.toLowerCase():QR_INICIAL.fondo,
    tarjeta:v.tarjeta===true,
    texto:typeof v.texto==="string"?v.texto.slice(0,24):QR_INICIAL.texto,
  };
}
function luminancia(color:string){
  if(!hex.test(color))return NaN;
  const [r,g,b]=[1,3,5].map(i=>Number.parseInt(color.slice(i,i+2),16)/255)
    .map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return r*0.2126+g*0.7152+b*0.0722;
}
export function contrasteQR(color:string,fondo:string){
  // No permite QR invertidos (módulos claros sobre fondo oscuro).
  const ratio=(luminancia(fondo)+0.05)/(luminancia(color)+0.05);
  return Number.isFinite(ratio)?ratio:0;
}
