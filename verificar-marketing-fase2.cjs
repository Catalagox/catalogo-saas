/* Pruebas locales sin red ni claves: node verificar-marketing-fase2.cjs */
require("./verificar-marketing.cjs");
const ts=require("typescript"), assert=require("node:assert/strict"), fs=require("node:fs");
const {createHmac,randomBytes}=require("node:crypto");
const old=require.extensions[".ts"];
require.extensions[".ts"]=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,file);
try {
 const {INICIAL}=require("./lib/marketing/modelo.ts");
 const {correoHtml,correoTexto}=require("./lib/marketing/plantilla.ts");
 const {verificarFirma}=require("./lib/marketing/firma-webhook.ts");
 const token="12345678-1234-4321-9876-123456789abc";
 const baja="https://linkes.bio/api/marketing/baja?token="+token;
 const html=correoHtml(INICIAL,false,baja);
 assert.ok(html.includes('href="'+baja+'"'));
 assert.ok(correoTexto(INICIAL,baja).includes(baja));
 assert.ok(!correoHtml(INICIAL).includes(token));
 const key=randomBytes(32), secreto="whsec_"+key.toString("base64");
 const cuerpo='{"type":"email.delivered"}', ahora=1700000000000, t=String(ahora/1000), id="msg_prueba";
 const firma=createHmac("sha256",key).update(id+"."+t+"."+cuerpo).digest("base64");
 const headers=new Headers({"svix-id":id,"svix-timestamp":t,"svix-signature":"v1,bad v1,"+firma});
 assert.equal(verificarFirma(cuerpo,headers,secreto,ahora),true);
 assert.equal(verificarFirma(cuerpo+" ",headers,secreto,ahora),false);
 assert.equal(verificarFirma(cuerpo,headers,secreto,ahora+301000),false);
 assert.equal(verificarFirma(cuerpo,headers,"whsec_"+randomBytes(32).toString("base64"),ahora),false);
 assert.equal(verificarFirma(cuerpo,new Headers(),secreto,ahora),false);
 console.log("OK: enlace de baja, texto plano y firma de webhook (alteración, clave errónea y caducidad rechazadas).");
}finally{if(old)require.extensions[".ts"]=old;else delete require.extensions[".ts"];}
