/* Verificación estática del SQL y del editor con una base simulada, sin servicios externos. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");
const { createHash } = require("node:crypto");
const leer = ruta => fs.readFileSync(ruta, "utf8").replace(/\r\n/g, "\n");
const puro = valor => JSON.parse(JSON.stringify(valor));
function cargar(ruta, imports = {}) {
  const codigo = ts.transpileModule(leer(ruta), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  vm.runInNewContext(codigo, { exports, URL, process, Date, require: mod => {
    assert.ok(mod in imports, "Importación no simulada: " + mod);
    return imports[mod];
  } });
  return exports;
}
const bloques = cargar("lib/sitios/bloques.ts");
const galeria = cargar("lib/sitios/galeria.ts");
const bienvenida = cargar("lib/sitios/bienvenida.ts", { "./bloques": bloques, "./galeria": galeria });
const direccion = cargar("lib/sitios/direccion-publica.ts");
const sql = leer("supabase/migrations/20261230000100_borrador_bienvenida.sql");
const previo = leer("docs/multisitio/05-activar-multisitio.sql");
const plantilla = JSON.parse(sql.match(/\$bienvenida\$([\s\S]*?)\$bienvenida\$::jsonb/)[1]);

// El modelo almacenado debe ser idéntico al que muestra la galería.
assert.deepEqual(plantilla, puro(bienvenida.crearBloquesBienvenida()));
assert.ok(plantilla.length <= 20);
assert.equal(new Set(plantilla.map(b => b.id)).size, plantilla.length);
assert.ok(bloques.esBienvenidaServicios(plantilla));
assert.equal(plantilla.filter(b => b.rol === "servicio").length, 4);
assert.equal(plantilla.filter(b => b.rol === "red-social").length, 6);
assert.equal(bloques.leerDisenoPerfil(plantilla).imagenGaleria, "retrato-profesional");
assert.ok(fs.existsSync("public" + bienvenida.imagenPortadaBienvenida(bloques.leerDisenoPerfil(plantilla))));

// La única modificación de la RPC está entre la creación de Bienvenida y el else.
const funcion = texto => texto.match(/create or replace function public\.crear_sitio_con_direccion\([\s\S]*?\n\$\$;/)[0];
const anterior = funcion(previo);
const nueva = funcion(sql);
const extra = nueva.match(/(elsif p_plantilla='bienvenida' then\n    v_catalogo := public\.crear_pagina_en_catalogos\(p_nombre,p_pais_code\);)\n([\s\S]*?)\n  else/);
assert.ok(extra);
assert.equal(nueva.replace(extra[0], extra[1] + "\n  else"), anterior);
assert.match(extra[2], /insert into public\.sitio_borradores\(catalogo_id,titulo,texto_boton,url_boton,bloques\)/);
assert.match(extra[2], /values\(v_catalogo,'Bienvenidos a mi sitio','','',/);
assert.match(extra[2], /if not found then raise exception/);
assert.doesNotMatch(extra[2], /sitio_publicaciones|publicar_bienvenida/);
const huella = cuerpo => createHash("md5").update(cuerpo.split("as $$")[1].split("$$;")[0].replace(/\s+/g, "")).digest("hex");
assert.ok(sql.includes("'" + huella(anterior) + "'"));
assert.ok(sql.includes("'" + huella(nueva) + "'"));
assert.match(nueva, /security invoker set search_path=''/);
assert.match(sql, /commit;\s*$/);
assert.match(leer("components/auth/OnboardingForm.tsx"), /const destino = esPagina \? "\/dashboard\/editor\?alta=1" : "\/suscripcion"/);

// Ejercitar la carga real de la página del editor sin query de plantilla.
let borrador = null, publicacion = null;
let sitios = { id: "nuevo-perfil", nombre: "prueba", slug: "prueba", pais_code: "AR", formato_enlace_publico: "subdominio", dominio_enlace_publico: "linkes.bio" };
const db = {
  auth: { getUser: async () => ({ data: { user: { id: "propietario", identities: [] } }, error: null }) },
  from(tabla) {
    const q = { select: () => q, eq: () => q, maybeSingle: async () => {
      const datos = { catalogos: sitios, sitio_borradores: borrador, perfil_plus_acceso: null }[tabla];
      assert.notEqual(datos, undefined);
      return { data: datos, error: null };
    } };
    return q;
  },
  rpc(nombre) {
    assert.equal(nombre, "obtener_bloques_publicados");
    return { maybeSingle: async () => ({ data: publicacion, error: null }) };
  }
};
const editor = cargar("app/(dashboard)/dashboard/editor/page.tsx", {
  "next/navigation": { redirect: url => { throw new Error("Redirección no esperada: " + url); } },
  "react/jsx-runtime": { jsx: (_tipo, props) => props },
  "@/lib/supabase/server": { createClient: async () => db },
  "@/lib/sitios/bloques": bloques,
  "@/lib/sitios/bienvenida": bienvenida,
  "@/lib/sitios/direccion-publica": direccion,
  "./FormularioBienvenida": { default: () => null },
}).default;
const abrir = params => editor({ searchParams: Promise.resolve(params) });
async function probar() {
  // Simular los datos que quedan escritos después de aplicar la migración.
  borrador = { titulo: plantilla[0].texto, texto_boton: "", url_boton: "", bloques: plantilla };
  const inicial = await abrir({ alta: "1" });
  assert.equal(inicial.tieneBorrador, true);
  assert.equal(inicial.rutaPublicada, undefined);
  assert.equal(inicial.mostrarPasoAlta, true);
  assert.deepEqual(puro(inicial.inicial), plantilla);
  assert.equal(inicial.inicial, inicial.borradorInicial);
  const reabierto = await abrir({});
  assert.deepEqual(puro(reabierto.inicial), plantilla);
  assert.equal(reabierto.rutaPublicada, undefined);
  // Compatibilidad con el enlace de alta anterior durante el despliegue.
  assert.deepEqual(puro((await abrir({ alta: "1", plantilla: "bienvenida" })).inicial), plantilla);
  // No se modifican ni las páginas ya publicadas ni las otras plantillas.
  const personalizado = [{ id: "titulo-inicial", tipo: "titulo", texto: "Mi página editada" }];
  borrador = { titulo: personalizado[0].texto, texto_boton: "", url_boton: "", bloques: personalizado };
  publicacion = borrador;
  const existente = await abrir({});
  assert.deepEqual(puro(existente.inicial), personalizado);
  assert.equal(existente.rutaPublicada, "https://prueba.linkes.bio");
  const perfil = [{ id: "perfil-titulo", tipo: "titulo", texto: "Mi perfil", estilo: "perfil-enlaces" }];
  borrador = { ...borrador, bloques: perfil };
  publicacion = null;
  assert.deepEqual(puro((await abrir({})).inicial), perfil);
  console.log("OK Borrador: paridad SQL/plantilla, alcance de RPC, recarga del editor y páginas existentes (simulado).");
}
probar().catch(error => { console.error(error); process.exitCode = 1; });
