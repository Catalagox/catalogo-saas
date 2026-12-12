begin;
-- El pago y la cortesía tienen vencimientos independientes.
create table if not exists public.perfil_plus_cortesias (
  catalogo_id uuid primary key references public.catalogos(id) on delete cascade,
  vence_el timestamptz not null,
  actualizado_el timestamptz not null default now()
);
alter table public.perfil_plus_cortesias enable row level security;
revoke all on public.perfil_plus_cortesias from public, anon, authenticated;
grant select on public.perfil_plus_cortesias to authenticated, service_role;
drop policy if exists leer_cortesia_propia on public.perfil_plus_cortesias;
create policy leer_cortesia_propia on public.perfil_plus_cortesias for select to authenticated
using (exists (select 1 from public.catalogos c where c.id=catalogo_id and c.user_id=auth.uid() and c.tipo_sitio='pagina_web'));

create or replace view public.perfil_plus_acceso with (security_invoker=true) as
select coalesce(p.catalogo_id, g.catalogo_id) as catalogo_id, p.stripe_customer_id,
 greatest(p.vence_el,g.vence_el) as vence_el, g.vence_el as cortesia_hasta
from public.perfil_plus p full join public.perfil_plus_cortesias g using(catalogo_id);
revoke all on public.perfil_plus_acceso from public, anon, authenticated;
grant select on public.perfil_plus_acceso to authenticated, service_role;

-- Solo desde el SQL Editor con el rol administrador. Cero retira únicamente la cortesía.
create or replace function public.administrar_plus_cortesia(p_slug text, p_dias integer)
returns table (perfil text, cortesia_hasta timestamptz, acceso_hasta timestamptz)
language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
  if p_dias is null or p_dias < 0 then raise exception 'Usa días enteros positivos o 0 para retirar.'; end if;
  select c.id into strict v_id from public.catalogos c
    where c.slug=lower(btrim(p_slug)) and c.tipo_sitio='pagina_web';
  if p_dias=0 then
    delete from public.perfil_plus_cortesias where catalogo_id=v_id;
  else
    insert into public.perfil_plus_cortesias as g (catalogo_id,vence_el)
      values(v_id,now()+make_interval(days=>p_dias))
      on conflict (catalogo_id) do update set vence_el=excluded.vence_el, actualizado_el=now();
  end if;
  return query select c.slug::text,a.cortesia_hasta,a.vence_el from public.catalogos c
    left join public.perfil_plus_acceso a on a.catalogo_id=c.id where c.id=v_id;
exception when no_data_found then raise exception 'No se encontró una página con ese slug.';
end; $$;
revoke all on function public.administrar_plus_cortesia(text,integer) from public, anon, authenticated, service_role;

drop policy if exists perfil_plus_eventos_propietario on public.perfil_plus_eventos;
create policy perfil_plus_eventos_propietario on public.perfil_plus_eventos for select to authenticated
using (exists (select 1 from public.catalogos c join public.perfil_plus_acceso p on p.catalogo_id=c.id
 where c.id=perfil_plus_eventos.catalogo_id and c.user_id=auth.uid() and p.vence_el>now()));
create or replace function public.perfil_plus_publico(p_slug text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.catalogos c join public.perfil_plus_acceso p on p.catalogo_id = c.id
    where c.slug = p_slug and c.tipo_sitio = 'pagina_web' and p.vence_el > now()
  );
$$;
revoke all on function public.perfil_plus_publico(text) from public;
grant execute on function public.perfil_plus_publico(text) to anon, authenticated;

create or replace function public.registrar_evento_perfil_plus(p_slug text, p_enlace text)
returns void language sql security invoker set search_path = ''
as $$
  insert into public.perfil_plus_eventos (catalogo_id, dia, enlace_id, etiqueta)
  select c.id, (now() at time zone 'UTC')::date, coalesce(p_enlace, ''),
    coalesce(left(b.enlace->>'texto', 120), '')
  from public.catalogos c
  join public.perfil_plus_acceso p on p.catalogo_id = c.id and p.vence_el > now()
  join public.sitio_publicaciones s on s.catalogo_id = c.id
  left join lateral (
    select item enlace from jsonb_array_elements(
       case when jsonb_typeof(s.bloques) = 'array' then s.bloques else '[]'::jsonb end
    ) item where item->>'tipo' = 'enlace' and item->>'id' = p_enlace
      and item->>'url' ~* '^https://'
    limit 1
  ) b on true
  where c.slug = p_slug and c.tipo_sitio = 'pagina_web' and (p_enlace is null or b.enlace is not null)
  on conflict (catalogo_id, dia, enlace_id) do update
  set total = perfil_plus_eventos.total + 1, etiqueta = excluded.etiqueta;
$$;
revoke all on function public.registrar_evento_perfil_plus(text, text) from public, anon, authenticated;
grant execute on function public.registrar_evento_perfil_plus(text, text) to service_role;
notify pgrst, 'reload schema';
commit;
