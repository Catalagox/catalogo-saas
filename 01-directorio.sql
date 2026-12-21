begin;
create table if not exists public.linkes_presencia (
 cuenta uuid primary key references auth.users(id) on delete cascade,
 seccion text not null check(length(seccion)<=40),
 momento timestamptz not null default now()
);
alter table public.linkes_presencia enable row level security;
revoke all on public.linkes_presencia from public,anon,authenticated;
grant select,insert,update,delete on public.linkes_presencia to service_role;

create or replace function public.linkes_directorio_v1(busqueda text, filtro text, pagina integer)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 delete from public.linkes_presencia where momento < now()-interval '24 hours';
 return (
 with cuentas as (
 select u.id,u.email,coalesce(nullif(u.raw_user_meta_data->>'full_name',''),u.raw_user_meta_data->>'name','') nombre,
 u.created_at alta,u.last_sign_in_at ingreso,u.email_confirmed_at is not null confirmado,
 u.raw_app_meta_data->>'provider' proveedor,a.seccion,a.momento,
 coalesce(a.momento>=now()-interval '2 minutes',false) activo,
 s.sitios,coalesce(s.publicado,false) publicado
 from auth.users u left join public.linkes_presencia a on a.cuenta=u.id
 left join lateral (
 select string_agg(concat_ws(' · ',c.slug,c.nombre,c.pais_code,
 case when c.tipo_sitio='pagina_web' then
 case when p.catalogo_id is null then 'Sin publicar' else 'Publicado' end
 else concat('Tienda ',c.subscription_status,' ',c.plan_vence_el::date) end,
 case when pl.vence_el>now() then 'Plus hasta '||pl.vence_el::date end,
 case when g.vence_el>now() then 'Cortesía hasta '||g.vence_el::date end), ' / ' order by c.slug) sitios,
 bool_or(c.tipo_sitio='pagina_web' and p.catalogo_id is not null) publicado
 from public.catalogos c
 left join (select distinct catalogo_id from public.sitio_publicaciones) p on p.catalogo_id=c.id
 left join public.perfil_plus pl on pl.catalogo_id=c.id
 left join public.perfil_plus_cortesias g on g.catalogo_id=c.id
 where c.user_id=u.id
 ) s on true
 ), resultados as (
 select * from cuentas where strpos(lower(concat_ws(' ',email,nombre,sitios)),lower(busqueda))>0
 and case filtro when 'vivo' then activo when 'pendientes' then not confirmado
 when 'sin' then sitios is null when 'pausa' then momento is not null and not activo and not publicado
 and seccion in ('Plantillas','Editor','Inicio guiado') else true end
 ), lote as (
 select * from resultados order by momento desc nulls last,alta desc,id limit 25 offset 25*greatest(0,least(pagina,100000))
 )
 select jsonb_build_object('total',(select count(*) from resultados),'filas',coalesce((select jsonb_agg(l order by momento desc nulls last,alta desc,id) from lote l),'[]'::jsonb))
 );
end; $$;
revoke all on function public.linkes_directorio_v1(text,text,integer) from public,anon,authenticated;
grant execute on function public.linkes_directorio_v1(text,text,integer) to service_role;
commit;
