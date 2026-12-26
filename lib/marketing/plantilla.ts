import { type Contenido, PREFERENCIAS, RESPONDER_A } from "./modelo";
const site = "https://linkes.bio";
const cta = site + "/auth?redirect=%2Fdashboard";
const preferencias = site + PREFERENCIAS;
const esc = (s:string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function correoHtml(c: Contenido, preview = false, baja?: string) {
  const asset = preview ? "/marketing-correo/" : site + "/marketing-correo/";
  const parrafos = c.mensaje.split(/\n\s*\n/).map(p => '<p style="margin:0 0 16px;line-height:1.65">'+esc(p).replace(/\n/g,"<br>")+'</p>').join("");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(c.asunto)}</title></head>
<body style="margin:0;background:#e8eee9;color:#18221b;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#e8eee9"><tr><td align="center" style="padding:20px 8px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #d7e2d9">
<tr><td align="center" style="background:#101713;padding:34px 20px 26px;color:#fff">
<img src="${asset}logo.png" width="180" alt="Linkes.bio" style="vertical-align:middle;width:180px;max-width:100%;height:auto">
<h1 style="font-size:30px;line-height:1.22;margin:26px 0 12px;letter-spacing:-.6px">${esc(c.titular)}</h1>
<p style="font-size:16px;color:#c9dbce;line-height:1.5;margin:0 0 20px">Tus enlaces, tu estilo, un solo lugar.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:350px"><tr>
<td align="center" width="50%" style="padding:4px"><img src="${asset}perfil.jpg" alt="Ejemplo de perfil de enlaces" width="155" style="display:block;width:100%;max-width:155px;height:auto;border:2px solid #526258;border-radius:13px"></td>
<td align="center" width="50%" style="padding:4px"><img src="${asset}bienvenida.jpg" alt="Ejemplo de página de bienvenida" width="155" style="display:block;width:100%;max-width:155px;height:auto;border:2px solid #526258;border-radius:13px"></td>
</tr></table>
<p style="font-size:12px;color:#b7c8bd;margin:12px 0 0">Ejemplos de plantillas de Linkes.bio</p>
</td></tr>
<tr><td style="padding:26px 24px 18px;font-size:16px"><p style="font-weight:bold;margin:0 0 16px">¡Hola!</p>${parrafos}
<table role="presentation" cellspacing="0" cellpadding="0" width="100%"><tr><td align="center" bgcolor="#1ed760" style="border-radius:8px"><a href="${preview?"#":cta}" style="display:block;padding:17px 12px;text-decoration:none;color:#07150a;font-weight:bold">${esc(c.boton)}</a></td></tr></table>
<p style="margin:14px 0 0;font-size:13px;text-align:center;color:#516157">Plan gratuito de perfil con funciones limitadas.</p>
<p style="margin:25px 0 0;font-size:14px">Equipo de Linkes.bio</p></td></tr>
<tr><td align="center" style="padding:19px 20px;background:#f2f5f3;border-top:1px solid #e0e7e2;font-size:12px;line-height:1.65;color:#526258">
Linkes.bio · Anteriormente Catalagox<br>
<a href="${preview?"#":"mailto:"+RESPONDER_A}" style="color:#17643a">${RESPONDER_A}</a> · <a href="${preview?"#":site}" style="color:#17643a">linkes.bio</a><br>
<a href="${preview?"#":esc(baja||preferencias)}" style="color:#17643a">${baja?"Cancelar suscripción a publicidad":"Preferencias de correo y baja publicitaria"}</a> · <a href="${preview?"#":site+"/privacidad"}" style="color:#17643a">Privacidad</a>
</td></tr></table></td></tr></table></body></html>`;
}
export function correoTexto(c: Contenido, baja?: string) {
  return `${c.titular}\n\n¡Hola!\n\n${c.mensaje}\n\n${c.boton}: ${cta}\nPlan gratuito de perfil con funciones limitadas.\n\nEquipo de Linkes.bio\n${RESPONDER_A}\nPreferencias de correo y baja publicitaria: ${baja||preferencias}\nPrivacidad: ${site}/privacidad`;
}
