-- Administrador de Linkes.bio. Solo lectura, sin cambiar tablas de usuarios o pagos.
begin;
create or replace function public.linkes_analisis_v1(desde date,hasta date)
returns jsonb language sql stable security definer set search_path='' as $$
with cuentas as (
 select id, (created_at at time zone 'America/Argentina/Buenos_Aires')::date dia,
 email_confirmed_at is not null confirmado
 from auth.users where created_at >= (desde::timestamp at time zone 'America/Argentina/Buenos_Aires')
 and created_at < ((hasta+1)::timestamp at time zone 'America/Argentina/Buenos_Aires')
), sitios as (
 select c.user_id, c.tipo_sitio='pagina_web' perfil,
 case when trim(c.pais_code::text) ~* '^[a-z]{2}$' then upper(trim(c.pais_code::text)) else '?' end pais,
 exists(select 1 from public.sitio_publicaciones p where p.catalogo_id=c.id) publicado,
 exists(select 1 from public.perfil_plus p where p.catalogo_id=c.id and p.stripe_subscription_id is not null and p.vence_el>now()) plus,
 exists(select 1 from public.perfil_plus_cortesias g where g.catalogo_id=c.id and g.vence_el>now()) cortesia,
 coalesce(c.suscripcion_activa and c.subscription_status='active' and c.plan_vence_el>now(),false) vigente
 from public.catalogos c
), base as (
 select a.*, exists(select 1 from sitios s where s.user_id=a.id) sitio,
 exists(select 1 from sitios s where s.user_id=a.id and s.perfil) perfil,
 exists(select 1 from sitios s where s.user_id=a.id and s.perfil and s.publicado) publicado
 from cuentas a
), serie as (
 select desde+n dia,count(b.id) altas,count(b.id) filter(where confirmado) confirmadas,
 count(b.id) filter(where sitio) sitios,count(b.id) filter(where publicado) publicados
 from generate_series(0,least(365,hasta-desde)) n left join base b on b.dia=desde+n group by 1
), paises as (
 select s.pais,count(*) sitios,count(*) filter(where s.perfil and s.publicado) publicados
 from sitios s join cuentas a on a.id=s.user_id group by 1
), pausas as (
 select a.seccion,count(*) cantidad from public.linkes_presencia a
 where momento>=now()-interval '24 hours' and momento<now()-interval '2 minutes'
 and seccion in ('Plantillas','Inicio guiado','Editor')
 and not exists(select 1 from sitios s where s.user_id=a.cuenta and s.perfil and s.publicado)
 group by 1
)
select jsonb_build_object(
 'dias',(select jsonb_agg(serie order by dia) from serie),
 'paises',coalesce((select jsonb_agg(paises order by sitios desc,pais) from paises),'[]'::jsonb),
 'pausas',coalesce((select jsonb_agg(pausas order by cantidad desc,seccion) from pausas),'[]'::jsonb),
 'etapas',(select jsonb_build_array(
   count(*) filter(where not confirmado),
   count(*) filter(where confirmado and not sitio),
   count(*) filter(where confirmado and sitio and not perfil),
   count(*) filter(where confirmado and perfil and not publicado),
   count(*) filter(where confirmado and publicado)) from base),
 'planes',(select jsonb_build_array(
   count(*) filter(where perfil and not plus and not cortesia),
   count(*) filter(where perfil and plus),
   count(*) filter(where perfil and cortesia and not plus),
   count(*) filter(where perfil is not true and vigente),
   count(*) filter(where perfil is not true and not vigente)) from sitios)
);
$$;
revoke all on function public.linkes_analisis_v1(date,date) from public,anon,authenticated;
grant execute on function public.linkes_analisis_v1(date,date) to service_role;

-- Los identificadores solo se usan en el servidor para cotejar cargos de Stripe.
create or replace function public.linkes_clientes_cobros_v1()
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(distinct cliente),'[]'::jsonb) from (
 select stripe_customer_id cliente from public.catalogos
 union all select stripe_customer_id from public.perfil_plus
 ) x where cliente is not null;
$$;
revoke all on function public.linkes_clientes_cobros_v1() from public,anon,authenticated;
grant execute on function public.linkes_clientes_cobros_v1() to service_role;
commit;
