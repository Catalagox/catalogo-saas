-- Fase 3B. Aplicar tras 06, antes del despliegue del código.
-- No altera filas antiguas ni cambia suscripciones.
begin;
set local lock_timeout='8s';
set local statement_timeout='60s';

create table if not exists public.linkes_audiencia_horas (
  catalogo_id uuid not null references public.catalogos(id) on delete cascade,
  dia date not null,
  hora smallint not null check(hora between 0 and 23),
  pais text not null check(pais ~ '^[A-Z]{2}$'),
  dispositivo text not null check(dispositivo in ('movil','tablet','ordenador','desconocido')),
  fuente text not null check(fuente in ('qr','instagram','facebook','tiktok','whatsapp','youtube','google','bing','linkedin','x','interno','otros','directo')),
  visitas bigint not null default 0,
  navegadores bigint not null default 0,
  primary key(catalogo_id,dia,hora,pais,dispositivo,fuente)
);

-- Solo huellas de tokens aleatorios diarios, sin IP ni agente de usuario.
create table if not exists public.linkes_audiencia_control (
  catalogo_id uuid not null references public.catalogos(id) on delete cascade,
  dia date not null,
  huella text not null check(huella ~ '^[0-9a-f]{64}$'),
  ultimo timestamptz not null,
  cantidad integer not null check(cantidad between 1 and 50),
  primary key(catalogo_id,dia,huella)
);
create index if not exists linkes_audiencia_control_dia on public.linkes_audiencia_control(dia);

-- Tope de muestras aceptadas por sitio/día, no una medición de todas las visitas.
create table if not exists public.linkes_audiencia_cupo (
  catalogo_id uuid not null references public.catalogos(id) on delete cascade,
  dia date not null,
  cantidad integer not null check(cantidad between 1 and 10000),
  primary key(catalogo_id,dia)
);
alter table public.linkes_audiencia_horas enable row level security;
alter table public.linkes_audiencia_control enable row level security;
alter table public.linkes_audiencia_cupo enable row level security;
revoke all on public.linkes_audiencia_horas, public.linkes_audiencia_control,
  public.linkes_audiencia_cupo from public,anon,authenticated;
grant select,insert,update,delete on public.linkes_audiencia_horas,
  public.linkes_audiencia_control,public.linkes_audiencia_cupo to service_role;

-- Escritura privada: la API pública valida origen, consentimiento, país y bot.
create or replace function public.linkes_registrar_audiencia(
  p_slug text,p_tipo text,p_huella text,p_pais text,p_dispositivo text,p_fuente text
)
returns boolean language plpgsql security invoker set search_path='' as $$
declare
  v_id uuid;
  v_dia date := (now() at time zone 'UTC')::date;
  v_hora smallint := extract(hour from now() at time zone 'UTC')::smallint;
  v_nuevo integer;
begin
  if p_tipo not in ('pagina_web','tienda') or p_tipo is null
    or p_huella is null or p_huella !~ '^[0-9a-f]{64}$'
    or p_pais is null or p_pais !~ '^[A-Z]{2}$'
    or p_dispositivo is null or p_dispositivo not in ('movil','tablet','ordenador','desconocido')
    or p_fuente is null or p_fuente not in ('qr','instagram','facebook','tiktok','whatsapp','youtube','google','bing','linkedin','x','interno','otros','directo')
  then return false; end if;

  select c.id into v_id from public.catalogos c
  where c.slug=p_slug and c.tipo_sitio=p_tipo and (
    (p_tipo='pagina_web' and exists(select 1 from public.sitio_publicaciones s where s.catalogo_id=c.id)
      and exists(select 1 from public.perfil_plus_acceso p where p.catalogo_id=c.id and p.vence_el>now()))
    or (p_tipo='tienda' and c.pago_inicial_pendiente is false and (
      exists(select 1 from public.accesos_gratis a where a.catalogo_id=c.id and a.user_id=c.user_id and a.vence_el>now())
      or (c.suscripcion_activa is true and c.subscription_status in ('active','trial','trialing') and c.plan_vence_el>now())
    ))
  );
  if v_id is null then return false; end if;

  -- Serializa solo por sitio/día para verificar deduplicación y cupo.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_id::text||':'||v_dia::text,731));
  if exists(select 1 from public.linkes_audiencia_cupo where catalogo_id=v_id and dia=v_dia and cantidad>=10000)
  then return false; end if;

  -- Purga diferida de huellas antiguas, sin borrar los agregados.
  delete from public.linkes_audiencia_control a
    where a.catalogo_id=v_id and a.dia<v_dia;
  delete from public.linkes_audiencia_cupo a
    where a.catalogo_id=v_id and a.dia<v_dia;
  -- También limpiar sitios sin visitas recientes, en lotes acotados.
  delete from public.linkes_audiencia_control a where
    (a.catalogo_id,a.dia,a.huella) in (
      select x.catalogo_id,x.dia,x.huella from public.linkes_audiencia_control x
      where x.dia<v_dia order by x.dia limit 500 for update skip locked
    );
  delete from public.linkes_audiencia_cupo a where
    (a.catalogo_id,a.dia) in (
      select x.catalogo_id,x.dia from public.linkes_audiencia_cupo x
      where x.dia<v_dia order by x.dia limit 500 for update skip locked
    );

  insert into public.linkes_audiencia_control(catalogo_id,dia,huella,ultimo,cantidad)
  values(v_id,v_dia,p_huella,now(),1)
  on conflict(catalogo_id,dia,huella) do nothing;
  if found then
    v_nuevo:=1;
  else
    update public.linkes_audiencia_control
      set ultimo=now(),cantidad=cantidad+1
      where catalogo_id=v_id and dia=v_dia and huella=p_huella
        and ultimo<=now()-interval '30 seconds' and cantidad<50;
    if not found then return false; end if;
    v_nuevo:=0;
  end if;
  insert into public.linkes_audiencia_cupo as a(catalogo_id,dia,cantidad)
    values(v_id,v_dia,1)
    on conflict(catalogo_id,dia) do update set cantidad=a.cantidad+1;
  insert into public.linkes_audiencia_horas as a(catalogo_id,dia,hora,pais,dispositivo,fuente,visitas,navegadores)
    values(v_id,v_dia,v_hora,p_pais,p_dispositivo,p_fuente,1,v_nuevo)
    on conflict(catalogo_id,dia,hora,pais,dispositivo,fuente) do update
    set visitas=a.visitas+1,navegadores=a.navegadores+excluded.navegadores;
  return true;
end;
$$;
revoke all on function public.linkes_registrar_audiencia(text,text,text,text,text,text)
from public,anon,authenticated;
grant execute on function public.linkes_registrar_audiencia(text,text,text,text,text,text) to service_role;

-- Consulta privada de los agregados. No retorna hashes ni datos de visitantes.
create or replace function public.linkes_resumen_audiencia(p_catalogo uuid,p_dias integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  v_hoy date:=(now() at time zone 'UTC')::date;
  v_resultado jsonb;
begin
  if p_dias is null or p_dias not in (7,30,90) or public.linkes_acceso_analitica(p_catalogo) is null
  then return null; end if;
  with eventos as materialized (
    select dia,hora,pais,dispositivo,fuente,visitas,navegadores
    from public.linkes_audiencia_horas
    where catalogo_id=p_catalogo and dia between v_hoy-p_dias+1 and v_hoy
  )
  select jsonb_build_object(
    'desde',(select min(dia) from public.linkes_audiencia_horas where catalogo_id=p_catalogo),
    'visitas',coalesce((select sum(visitas) from eventos),0),
    'navegadores',coalesce((select sum(navegadores) from eventos),0),
    'qr',coalesce((select sum(visitas) from eventos where fuente='qr'),0),
    'paises',coalesce((select jsonb_agg(to_jsonb(t) order by total desc,clave)
      from (select pais as clave,sum(visitas) as total from eventos group by pais) t),'[]'::jsonb),
    'dispositivos',coalesce((select jsonb_agg(to_jsonb(t) order by total desc,clave)
      from (select dispositivo as clave,sum(visitas) as total from eventos group by dispositivo) t),'[]'::jsonb),
    'fuentes',coalesce((select jsonb_agg(to_jsonb(t) order by total desc,clave)
      from (select fuente as clave,sum(visitas) as total from eventos group by fuente) t),'[]'::jsonb),
    'horas',coalesce((select jsonb_agg(to_jsonb(t) order by hora)
      from (select hora,sum(visitas) as total from eventos group by hora) t),'[]'::jsonb)
  ) into v_resultado;
  return v_resultado;
end;
$$;
revoke all on function public.linkes_resumen_audiencia(uuid,integer) from public,anon;
grant execute on function public.linkes_resumen_audiencia(uuid,integer) to authenticated;

-- Optimizar las estadísticas clásicas: agregar los eventos de tienda en DB.
-- La autorización se comprueba antes de acceder a cualquier fila.
create or replace function public.linkes_eventos_tienda_agrupados(
  p_catalogo uuid,p_desde date,p_hasta date
)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_propietario uuid; v_creado timestamptz; v_resultado jsonb;
begin
  if p_desde is null or p_hasta is null or p_hasta<p_desde or p_hasta-p_desde>179
    or p_hasta>(now() at time zone 'UTC')::date
    or public.linkes_acceso_analitica(p_catalogo) is null
  then return null; end if;
  select user_id,created_at into v_propietario,v_creado from public.catalogos
    where id=p_catalogo and user_id=auth.uid() and tipo_sitio='tienda';
  if not found then return null; end if;
  with eventos as (
    select created_at,tipo,entidad_id,entidad_nombre,false as historico
      from public.estadisticas
      where catalogo_id=p_catalogo and user_id=v_propietario
        and created_at>=(p_desde::timestamp at time zone 'UTC')
        and created_at<((p_hasta+1)::timestamp at time zone 'UTC')
    union all
    select created_at,tipo,entidad_id,entidad_nombre,true as historico
      from public.estadisticas where catalogo_id is null and user_id=v_propietario
        and created_at>=v_creado and created_at>=(p_desde::timestamp at time zone 'UTC')
        and created_at<((p_hasta+1)::timestamp at time zone 'UTC')
  ), agrupados as (
    select (created_at at time zone 'UTC')::date as dia,tipo,entidad_id,
      (array_agg(entidad_nombre order by created_at desc))[1] as entidad_nombre,
      historico,count(*)::bigint as total
      from eventos where tipo in ('menu_view','producto_view','qr_scan','categoria_view')
      group by (created_at at time zone 'UTC')::date,tipo,entidad_id,historico
      order by dia,tipo,entidad_id,historico limit 30001
  )
  select coalesce(jsonb_agg(to_jsonb(a)),'[]'::jsonb) into v_resultado from agrupados a;
  return v_resultado;
end;
$$;
revoke all on function public.linkes_eventos_tienda_agrupados(uuid,date,date) from public,anon;
grant execute on function public.linkes_eventos_tienda_agrupados(uuid,date,date) to authenticated;

notify pgrst,'reload schema';
commit;
