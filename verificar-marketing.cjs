/* Prueba local sin Supabase ni Resend: node verificar-marketing.cjs */
const ts = require("typescript");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const antiguo = require.extensions[".ts"];
require.extensions[".ts"] = (mod, filename) => {
  const codigo=ts.transpileModule(fs.readFileSync(filename,"utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}
  }).outputText;
  mod._compile(codigo,filename);
};
try {
  const {INICIAL,validarContenido,esUuid} = require("./lib/marketing/modelo.ts");
  const {correoHtml,correoTexto} = require("./lib/marketing/plantilla.ts");
  assert.deepEqual(validarContenido(INICIAL),INICIAL);
  assert.equal(validarContenido({...INICIAL,asunto:"a\r\nb"}),null);
  assert.equal(validarContenido({...INICIAL,segmento:"todos"}),null);
  assert.equal(validarContenido({...INICIAL,mensaje:"x".repeat(1801)}),null);
  assert.equal(esUuid("no"),false);
  const html=correoHtml({...INICIAL,titular:"<script>alert(1)</script>"});
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("https://linkes.bio/marketing-correo/logo.png"));
  assert.ok(html.includes("https://linkes.bio/dashboard/preferencias-correo"));
  assert.ok(correoHtml(INICIAL,true).includes('href="#"'));
  assert.ok(correoTexto(INICIAL).includes("contacto@linkes.bio"));
  for(const file of ["logo.png","perfil.jpg","bienvenida.jpg"])
    assert.ok(fs.existsSync(path.join(__dirname,"public","marketing-correo",file)));
  console.log("OK: validación, HTML seguro, enlaces, texto plano e imágenes de campaña.");
}finally {
  if(antiguo)require.extensions[".ts"]=antiguo;else delete require.extensions[".ts"];
}
