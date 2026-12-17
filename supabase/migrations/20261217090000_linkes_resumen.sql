-- Ejecutar una vez en el SQL Editor como propietario. No modifica cuentas ni planes.
begin;
create or replace function public.linkes_resumen_v1()
returns jsonb language sql stable security definer set search_path = '' as $$
with base as (
 select u.id,u.created_at,u.email_confirmed_at is not null as confirmado,
        u.last_sign_in_at is not null as ingreso,
        coalesce(u.raw_app_meta_data->>'provider','otro') as proveedor,
        lower(u.email) as correo,
        exists(select 1 from public.catalogos c where c.user_id=u.id) as sitio,
        exists(select 1 from public.catalogos c join public.sitio_publicaciones p on p.catalogo_id=c.id
               where c.user_id=u.id and c.tipo_sitio='pagina_web') as publicado
 from auth.users u
), recientes as (
 select *,case when split_part(correo,'@',2) in ('gmail.com','googlemail.com')
 then replace(split_part(split_part(correo,'@',1),'+',1),'.','') end as buzon
 from base where created_at>=now()-interval '7 days'
), grupos as (
 select count(*) as cuentas from recientes where not sitio and buzon<>'' group by buzon having count(*)>1
), horas as (
 select date_trunc('hour',created_at at time zone 'America/Argentina/Buenos_Aires') as hora,count(*) as cantidad
 from recientes where not sitio group by 1 order by 2 desc,1 desc limit 5
), dias as (
 select (now() at time zone 'America/Argentina/Buenos_Aires')::date-i as dia from generate_series(0,13) i
), serie as (
 select d.dia,count(b.id) as altas,count(b.id) filter(where b.sitio) as con_sitio
 from dias d left join base b on (b.created_at at time zone 'America/Argentina/Buenos_Aires')::date=d.dia group by d.dia
), fuentes as (
 select proveedor,count(*) as altas,count(*) filter(where not sitio) as sin_sitio
 from recientes group by proveedor
), lista as (
 select left(id::text,8) as referencia,created_at as fecha,proveedor,confirmado,ingreso
 from recientes where not sitio order by created_at desc limit 250
)
select jsonb_build_object(
 'fecha',now(),'total',count(*),'sin',count(*) filter(where not sitio),
 'hoy',count(*) filter(where created_at>=now()-interval '24 hours'),
 'mes',count(*) filter(where created_at>=now()-interval '30 days'),
 'semana',(select count(*) from recientes),
 'faltan',(select count(*) from recientes where not sitio),
 'pendientes',(select count(*) from recientes where not sitio and not confirmado),
 'sinIngreso',(select count(*) from recientes where not sitio and confirmado and not ingreso),
 'conIngreso',(select count(*) from recientes where not sitio and confirmado and ingreso),
 'publicaron',(select count(*) from recientes where publicado),
 'grupos',(select count(*) from grupos),'alias',(select coalesce(sum(cuentas),0) from grupos),
 'horas',coalesce((select jsonb_agg(h order by cantidad desc,hora desc) from horas h),'[]'::jsonb),
 'dias',(select jsonb_agg(s order by dia) from serie s),
 'fuentes',coalesce((select jsonb_agg(f order by altas desc) from fuentes f),'[]'::jsonb),
 'lista',coalesce((select jsonb_agg(l order by fecha desc) from lista l),'[]'::jsonb),
 'perfiles',(select count(*) from public.catalogos where tipo_sitio='pagina_web'),
 'publicados',(select count(*) from public.catalogos c where tipo_sitio='pagina_web' and exists(select 1 from public.sitio_publicaciones p where p.catalogo_id=c.id)),
 'plus',(select count(*) from public.perfil_plus where stripe_subscription_id is not null and vence_el>now()),
 'cortesias',(select count(*) from public.perfil_plus_cortesias where vence_el>now()),
 'tiendas',(select count(*) from public.catalogos where coalesce(tipo_sitio,'tienda')='tienda'),
 'activas',(select count(*) from public.catalogos where coalesce(tipo_sitio,'tienda')='tienda' and suscripcion_activa and subscription_status='active' and plan_vence_el>now()),
 'productos',(select count(*) from public.productos)
) from base;
$$;
revoke all on function public.linkes_resumen_v1() from public,anon,authenticated;
grant execute on function public.linkes_resumen_v1() to service_role;
commit;
-- Solo este resultado agregado se puede compartir sin enviar la lista de cuentas.
select r-'lista' as resumen from public.linkes_resumen_v1() r;
