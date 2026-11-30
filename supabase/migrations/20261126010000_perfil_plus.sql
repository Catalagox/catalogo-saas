begin;
create table public.perfil_plus (
  catalogo_id uuid primary key references public.catalogos(id) on delete cascade,
  stripe_customer_id text unique not null,
  stripe_subscription_id text unique,
  vence_el timestamptz,
  checkout_en_curso boolean not null default false
);
alter table public.perfil_plus enable row level security;
revoke all on public.perfil_plus from public, anon, authenticated;
grant select on public.perfil_plus to authenticated;
grant select, insert, update on public.perfil_plus to service_role;
create policy perfil_plus_propietario on public.perfil_plus for select to authenticated
using (exists (select 1 from public.catalogos c where c.id = catalogo_id and c.user_id = auth.uid()));

create table public.perfil_plus_eventos (
  catalogo_id uuid not null references public.catalogos(id) on delete cascade,
  dia date not null,
  enlace_id text not null,
  etiqueta text not null,
  total bigint not null default 1,
  primary key (catalogo_id, dia, enlace_id)
);
alter table public.perfil_plus_eventos enable row level security;
revoke all on public.perfil_plus_eventos from public, anon, authenticated;
grant select on public.perfil_plus_eventos to authenticated;
grant select, insert, update on public.perfil_plus_eventos to service_role;
create policy perfil_plus_eventos_propietario on public.perfil_plus_eventos for select to authenticated
using (exists (select 1 from public.catalogos c join public.perfil_plus p on p.catalogo_id = c.id
  where c.id = perfil_plus_eventos.catalogo_id and c.user_id = auth.uid() and p.vence_el > now()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('perfil-plus-fotos', 'perfil-plus-fotos', true, 2097152, array['image/webp'])
on conflict (id) do nothing;

create function public.perfil_plus_publico(p_slug text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.catalogos c join public.perfil_plus p on p.catalogo_id = c.id
    where c.slug = p_slug and c.tipo_sitio = 'pagina_web' and p.vence_el > now()
  );
$$;
revoke all on function public.perfil_plus_publico(text) from public;
grant execute on function public.perfil_plus_publico(text) to anon, authenticated;

create function public.registrar_evento_perfil_plus(p_slug text, p_enlace text)
returns void language sql security invoker set search_path = ''
as $$
  insert into public.perfil_plus_eventos (catalogo_id, dia, enlace_id, etiqueta)
  select c.id, (now() at time zone 'UTC')::date, coalesce(p_enlace, ''),
    coalesce(left(b.enlace->>'texto', 120), '')
  from public.catalogos c
  join public.perfil_plus p on p.catalogo_id = c.id and p.vence_el > now()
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
create function public.resumen_perfil_plus(p_catalogo uuid)
returns table (enlace_id text, etiqueta text, total bigint)
language sql stable security invoker set search_path = ''
as $$
  select e.enlace_id, (array_agg(e.etiqueta order by e.dia desc))[1], sum(e.total)::bigint
  from public.perfil_plus_eventos e
  where e.catalogo_id = p_catalogo and e.dia >= (now() at time zone 'UTC')::date - 29
  group by e.enlace_id
  order by sum(e.total) desc;
$$;
revoke all on function public.resumen_perfil_plus(uuid) from public, anon, authenticated;
grant execute on function public.resumen_perfil_plus(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
