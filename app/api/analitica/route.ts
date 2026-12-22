import { createClient } from "@/lib/supabase/server";
import { elegirSitio, tipoSitio } from "@/lib/sitios/seleccion";
import { tipoActivoServidor } from "@/lib/sitios/seleccion-servidor";
import { fechaUTC, rango, resumir, type Evento, type Metrica, type Pedido } from "@/lib/analitica/metricas";

const headers = { "Cache-Control": "private, no-store" };
const respuesta = (data: unknown, status = 200) => Response.json(data, { status, headers });
const PAGINA = 500;
const LIMITE = 30000;
class RangoGrande extends Error {}
type Resultado<T> = { data: T[] | null; error: unknown };
async function leer<T>(consulta: (desde: number, hasta: number) => PromiseLike<Resultado<T>>): Promise<T[]> {
  const filas:T[] = [];
  for (let desde = 0; ; desde += PAGINA) {
    const {data,error} = await consulta(desde, desde+PAGINA-1);
    if (error) throw error;
    if (!data?.length) return filas;
    if (filas.length + data.length > LIMITE) throw new RangoGrande();
    filas.push(...data);
    if (data.length < PAGINA) return filas;
  }
}
type FilaTienda = {created_at:string;tipo:string;entidad_id:string|null;entidad_nombre:string|null;catalogo_id:string|null};
type FilaPerfil = {dia:string;enlace_id:string;etiqueta:string;total:number|string};
const tipos: Record<string,Metrica> = {menu_view:"visitas",producto_view:"productos",categoria_view:"categorias",qr_scan:"qr"};

export async function GET(req: Request) {
  try {
    const db = await createClient();
    const {data:{user}, error: authError} = await db.auth.getUser();
    if(authError || !user) return respuesta({mensaje:"Inicia sesión."},401);
    const dias = Number(new URL(req.url).searchParams.get("dias") ?? 30);
    if(![7,30,90].includes(dias)) return respuesta({mensaje:"Período inválido."},400);
    const ahora = new Date();
    const periodo = rango(dias, ahora);
    const {data:sitios,error} = await db.from("catalogos").select("id,nombre,tipo_sitio,created_at,pago_inicial_pendiente").eq("user_id",user.id);
    if(error) throw error;
    const sitio = elegirSitio(sitios,await tipoActivoServidor());
    const tipo = tipoSitio(sitio?.tipo_sitio);
    if(!sitio || !tipo) return respuesta({mensaje:"No encontramos tu sitio."},404);
    const {data:acceso,error:accesoError} = await db.rpc("linkes_acceso_analitica",{p_catalogo_id:sitio.id});
    if(accesoError) throw accesoError;
    if(!["cortesia","plus","tienda"].includes(acceso)) return respuesta({estado:"bloqueado",nombre:sitio.nombre,tipo});
    const inicio = periodo.anterior+"T00:00:00Z";
    const fin = periodo.finExclusivo+"T00:00:00Z";
    let eventos: Evento[] = [];
    let pedidos: Pedido[] = [];
    if(tipo === "pagina_web") {
      const filas = await leer<FilaPerfil>((a,b) => db.from("perfil_plus_eventos")
        .select("dia,enlace_id,etiqueta,total").eq("catalogo_id",sitio.id)
        .gte("dia",periodo.anterior).lte("dia",periodo.hasta).order("dia").order("enlace_id").range(a,b));
      eventos = filas.map(f => ({fecha:f.dia,tipo:f.enlace_id?"clics":"visitas",cantidad:Number(f.total),entidad:f.enlace_id,nombre:f.etiqueta}));
    } else {
      const base = () => db.from("estadisticas").select("created_at,tipo,entidad_id,entidad_nombre,catalogo_id")
        .eq("user_id",user.id).in("tipo",Object.keys(tipos)).gte("created_at",inicio).lt("created_at",fin);
      const [exactas,heredadas,ventas] = await Promise.all([
        leer<FilaTienda>((a,b) => base().eq("catalogo_id",sitio.id).order("created_at").order("id").range(a,b)),
        sitio.created_at ? leer<FilaTienda>((a,b) => base().is("catalogo_id",null).gte("created_at",sitio.created_at).order("created_at").order("id").range(a,b)) : Promise.resolve([]),
        leer<Pedido>((a,b) => db.from("pedidos").select("created_at,estado_pedido,estado_pago,moneda,total")
          .eq("catalogo_id",sitio.id).gte("created_at",inicio).lt("created_at",fin).order("created_at").order("id").range(a,b)),
      ]);
      eventos = [...exactas,...heredadas].map(f => ({fecha:fechaUTC(f.created_at),tipo:tipos[f.tipo],cantidad:1,entidad:f.entidad_id,nombre:f.entidad_nombre,historico:!f.catalogo_id}));
      pedidos = ventas;
    }
    return respuesta({estado:"listo",nombre:sitio.nombre,tipo,acceso,informe:resumir(eventos,pedidos,dias,ahora)});
  } catch(e) {
    if(e instanceof RangoGrande) return respuesta({mensaje:"Hay demasiados registros para este período. Selecciona uno más corto."},422);
    return respuesta({mensaje:"No pudimos consultar las estadísticas. Comprueba la conexión y vuelve a intentar."},503);
  }
}
