import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {rango,resumir,variacion,clicsPor100,csvDiario,celdaCSV,fechaUTC} from "../../lib/analitica/metricas.ts";
const read=f=>readFileSync(new URL("../../"+f,import.meta.url),"utf8");
const ahora = new Date("2026-12-22T19:00:00Z");
test("intervalos UTC consecutivos, mismo número de días, cruce de año",()=>{
  assert.deepEqual(rango(7,ahora), {desde:"2026-12-16",hasta:"2026-12-22",anterior:"2026-12-09",finExclusivo:"2026-12-23"});
  assert.equal(rango(7,new Date("2027-01-03T12:00Z")).anterior,"2026-12-21");
  assert.equal(fechaUTC("2026-12-22T23:00:00-03:00"),"2026-12-23");
  assert.throws(()=>rango(365,ahora));
});
test("perfil: separa períodos, suma agregados y cuenta enlaces distintos",()=>{
  const i=resumir([
    {fecha:"2026-12-16",tipo:"visitas",cantidad:10},
    {fecha:"2026-12-22",tipo:"clics",cantidad:7,entidad:"a",nombre:"Instagram"},
    {fecha:"2026-12-16",tipo:"clics",cantidad:5,entidad:"a",nombre:"Nombre antiguo"},
    {fecha:"2026-12-15",tipo:"visitas",cantidad:4},
    {fecha:"2026-12-15",tipo:"clics",cantidad:2,entidad:"b",nombre:"WhatsApp"},
    {fecha:"2026-12-23",tipo:"visitas",cantidad:999},
  ],[],7,ahora);
  assert.equal(i.totales.visitas,10);assert.equal(i.totales.clics,12);
  assert.equal(i.comparacion.visitas,4);assert.equal(i.enlacesActivos,1);
  assert.equal(i.enlacesAnteriores,1);assert.equal(i.ranking[0].nombre,"Instagram");
  assert.equal(i.ranking[0].total,12);assert.equal(clicsPor100(12,10),120);
  assert.equal(i.actual.length,7);assert.equal(i.anterior.length,7);
});
test("tienda: histórico separado, detalle solo cuando existe, pedidos por estado y moneda",()=>{
  const i=resumir([
    {fecha:"2026-12-16",tipo:"visitas",cantidad:1,historico:true},
    {fecha:"2026-12-16",tipo:"productos",cantidad:1,historico:true},
    {fecha:"2026-12-22",tipo:"productos",cantidad:2,entidad:"a",nombre:"A"},
    {fecha:"2026-12-15",tipo:"qr",cantidad:2},
  ],[
    {created_at:"2026-12-17T12:00Z",estado_pago:"pagado",estado_pedido:"entregado",moneda:"USD",total:"25"},
    {created_at:"2026-12-17T12:00Z",estado_pago:"pagado",estado_pedido:"entregado",moneda:"ARS",total:5000},
    {created_at:"2026-12-17T12:00Z",estado_pago:"pagado",estado_pedido:"cancelado",moneda:"USD",total:1000},
    {created_at:"2026-12-17T12:00Z",estado_pago:"pendiente",estado_pedido:"nuevo",moneda:"USD",total:10},
  ],7,ahora);
  assert.equal(i.historico,2);assert.equal(i.sinDetalle,1);assert.equal(i.totales.productos,3);
  assert.equal(i.ranking.length,1);assert.equal(i.ranking[0].total,2);
  assert.equal(i.comparacion.qr,2);assert.equal(i.totales.pedidos,4);
  assert.equal(i.totales.pagados,2);assert.equal(i.cancelados,1);
  assert.deepEqual(i.importes,[{moneda:"USD",total:25},{moneda:"ARS",total:5000}]);
});
test("sin registros nunca fabrica variación, tasa ni ventas",()=>{
  const i=resumir([],[],90,ahora);
  assert.equal(i.actual.length,90);assert.equal(i.totales.visitas,0);
  assert.equal(variacion(1,0),null);assert.equal(variacion(0,0),0);
  assert.equal(variacion(3,2),50);assert.equal(clicsPor100(4,0),null);
  assert.deepEqual(i.importes,[]);
  assert.match(csvDiario(i,"pagina_web"),/Fecha UTC/);
  assert.equal(celdaCSV("=1+1"),'"\'=1+1"');
});
test("ranking acotado por tipo y totales no truncados",()=>{
  const eventos=Array.from({length:100},(_,i)=>({fecha:"2026-12-22",tipo:"productos",cantidad:i+1,entidad:String(i),nombre:String(i)}));
  const i=resumir(eventos,[],7,ahora);
  assert.equal(i.ranking.length,30);assert.equal(i.ranking[0].total,100);assert.equal(i.totales.productos,5050);
});
test("consulta autorizada por sesión, sitio seleccionado, permiso de DB y fechas",()=>{
  const api=read("app/api/analitica/route.ts");
  assert.match(api,/db\.auth\.getUser\(\)/);
  assert.match(api,/\.eq\("user_id",user\.id\)/);
  assert.match(api,/elegirSitio\(sitios,await tipoActivoServidor\(\)\)/);
  assert.match(api,/rpc\("linkes_acceso_analitica",\{p_catalogo_id:sitio\.id\}\)/);
  assert.match(api,/\.eq\("catalogo_id",sitio\.id\)/);
  assert.match(api,/rpc\("linkes_eventos_tienda_agrupados",\{p_catalogo:sitio.id/);
  const sql=read("docs/multisitio/07-audiencia-analitica.sql");
  assert.match(sql,/catalogo_id is null and user_id=v_propietario/);
  assert.match(sql,/created_at>=v_creado/);
  assert.match(api,/private, no-store/);
  assert.doesNotMatch(api,/createAdminClient|service_role/);
});
test("la migración conserva históricos, impide vinculación ajena y exige acceso pagado o cortesía",()=>{
  const sql=read("docs/multisitio/06-analitica-por-sitio.sql");
  assert.match(sql,/c\.user_id=new\.user_id and c\.tipo_sitio='tienda'/);
  assert.match(sql,/p\.id=new\.entidad_id and p\.catalogo_id=v_id/);
  assert.match(sql,/c\.id=new\.entidad_id and c\.catalogo_id=v_id/);
  assert.match(sql,/where id=p_catalogo_id and user_id=auth\.uid\(\)/);
  assert.match(sql,/v_cortesia>now\(\)/);
  assert.match(sql,/pago_inicial_pendiente is false/);
  assert.match(sql,/as restrictive for select to authenticated/);
  assert.doesNotMatch(sql,/update public\.estadisticas|delete from public\.estadisticas|drop table/i);
  assert.ok(sql.trim().endsWith("commit;"));
});
test("los tres eventos comerciales llevan el sitio exacto",()=>{
  assert.match(read("app/(public)/[slug]/page.tsx"),/registrarEstadistica\(catalogoDB\.id, catalogoDB\.user_id, Boolean\(qr\)\)/);
  assert.match(read("app/(public)/[slug]/[producto]/page.tsx"),/catalogo_id: catalogoDB\.id,\s+entidad_id: producto\.id/);
  assert.match(read("components/public/TiendaClient.tsx"),/catalogo_id: tienda\.id,\s+entidad_id: categoriaId/);
});
