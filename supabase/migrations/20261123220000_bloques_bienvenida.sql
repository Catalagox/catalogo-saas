begin;

alter table public.sitio_borradores add column if not exists bloques jsonb;
alter table public.sitio_publicaciones add column if not exists bloques jsonb;

alter table public.sitio_borradores
  add constraint sitio_borradores_bloques_validos check (
    bloques is null or case when jsonb_typeof(bloques) = 'array'
      then jsonb_array_length(bloques) between 1 and 20
        and octet_length(bloques::text) <= 65536
      else false
    end
  );

create or replace function public.publicar_bienvenida(p_catalogo_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text;
begin
  select c.slug into v_slug
  from public.catalogos as c
  where c.id = p_catalogo_id
    and c.user_id = (select auth.uid())
    and c.tipo_sitio = 'pagina_web'
  for update;

  if v_slug is null or btrim(v_slug) = '' then
    raise exception 'La página no está disponible para publicar.';
  end if;

  insert into public.sitio_publicaciones (
    catalogo_id, titulo, texto_boton, url_boton, bloques
  )
  select b.catalogo_id, b.titulo, b.texto_boton, b.url_boton, b.bloques
  from public.sitio_borradores as b
  where b.catalogo_id = p_catalogo_id
  on conflict (catalogo_id) do update set
    titulo = excluded.titulo,
    texto_boton = excluded.texto_boton,
    url_boton = excluded.url_boton,
    bloques = excluded.bloques;

  if not found then
    raise exception 'Guarda un borrador antes de publicar.';
  end if;

  return v_slug;
end;
$$;

create function public.obtener_bloques_publicados(p_slug text)
returns table (titulo text, texto_boton text, url_boton text, bloques jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select p.titulo, p.texto_boton, p.url_boton, p.bloques
  from public.sitio_publicaciones as p
  join public.catalogos as c on c.id = p.catalogo_id
  where c.slug = p_slug and c.tipo_sitio = 'pagina_web';
$$;

revoke execute on function public.obtener_bloques_publicados(text)
  from public, anon, authenticated;
grant execute on function public.obtener_bloques_publicados(text)
  to anon, authenticated;

notify pgrst, 'reload schema';
commit;
