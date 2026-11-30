begin;

do $$
begin
  if pg_catalog.to_regprocedure('public.crear_pagina_en_catalogos(text,text)') is null
     or pg_catalog.to_regprocedure('public.obtener_bloques_publicados(text)') is null
     or not exists (
       select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'sitio_borradores'
         and column_name = 'bloques' and data_type = 'jsonb'
     ) then
    raise exception 'Aplica primero el alta de páginas y la migración de bloques.';
  end if;
end;
$$;

create table if not exists public.plantillas_pagina (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null,
  descripcion text not null,
  bloques jsonb not null check (
    case when jsonb_typeof(bloques) = 'array'
      then jsonb_array_length(bloques) between 1 and 20
        and octet_length(bloques::text) <= 65536
      else false
    end
  ),
  activa boolean not null default true
);

alter table public.plantillas_pagina enable row level security;
revoke all on public.plantillas_pagina from public, anon, authenticated;
grant select on public.plantillas_pagina to authenticated;

drop policy if exists leer_plantillas_pagina_activas on public.plantillas_pagina;
create policy leer_plantillas_pagina_activas on public.plantillas_pagina
  for select to authenticated using (activa);

insert into public.plantillas_pagina (id, nombre, descripcion, bloques)
values (
  'perfil-enlaces',
  'Perfil de enlaces',
  'Reúne tus redes, tu contacto y tus enlaces en una página.',
  '[
    {"id":"perfil-titulo","tipo":"titulo","texto":"Mi negocio","estilo":"perfil-enlaces"},
    {"id":"perfil-descripcion","tipo":"texto","texto":"Encuentra aquí mis redes y formas de contacto."}
  ]'::jsonb
)
on conflict (id) do nothing;

create or replace function public.crear_pagina_con_plantilla(
  p_nombre text, p_pais_code text, p_plantilla text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_usuario uuid := auth.uid();
  v_catalogo uuid;
  v_bloques jsonb;
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_usuario::text, 0));
  if exists (select 1 from public.catalogos where user_id = v_usuario) then
    raise exception 'Ya existe un sitio asociado con esta cuenta.';
  end if;

  select bloques into v_bloques
  from public.plantillas_pagina
  where id = p_plantilla and activa;

  if v_bloques is null then
    raise exception 'La plantilla ya no está disponible.';
  end if;

  perform public.crear_pagina_en_catalogos(p_nombre, p_pais_code);

  select id into strict v_catalogo
  from public.catalogos
  where user_id = v_usuario and tipo_sitio = 'pagina_web';

  v_bloques := pg_catalog.jsonb_set(v_bloques, '{0,texto}', pg_catalog.to_jsonb(btrim(p_nombre)), false);

  insert into public.sitio_borradores (catalogo_id, titulo, texto_boton, url_boton, bloques)
  values (v_catalogo, btrim(p_nombre), '', '', v_bloques)
  on conflict (catalogo_id) do update set bloques = excluded.bloques
  where sitio_borradores.bloques is null;

  if not found then
    raise exception 'El sitio ya tiene un borrador con bloques.';
  end if;

  return v_catalogo;
end;
$$;

revoke execute on function public.crear_pagina_con_plantilla(text, text, text)
  from public, anon, authenticated;
grant execute on function public.crear_pagina_con_plantilla(text, text, text)
  to authenticated;

notify pgrst, 'reload schema';
commit;
