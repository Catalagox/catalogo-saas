-- Fase 3A. Ejecutar en ensayo y después en producción ANTES del código nuevo.
-- No modifica ni reasigna eventos existentes. Conserva los IDs históricos.
begin;
set local lock_timeout = '8s';
set local statement_timeout = '60s';

do $$
begin
  if not exists (
    select 1 from pg_class where oid='public.estadisticas'::regclass and relrowsecurity
  ) or not exists (
    select 1 from pg_class where oid='public.perfil_plus_eventos'::regclass and relrowsecurity
  ) then raise exception 'Las tablas de eventos deben tener RLS activo.'; end if;
end;
$$;

alter table public.estadisticas
  add column if not exists catalogo_id uuid,
  add column if not exists entidad_id uuid,
  add column if not exists entidad_nombre text;

create index if not exists estadisticas_sitio_fecha_idx
  on public.estadisticas(catalogo_id, created_at);
create index if not exists estadisticas_historico_fecha_idx
  on public.estadisticas(user_id, created_at) where catalogo_id is null;

-- Los clientes antiguos todavía envían user_id. Los nuevos envían también
-- catalogo_id. El identificador explícito debe corresponder a esa tienda.
-- No se usa una FK con borrado en cascada: un ID histórico nunca se reasigna.
create or replace function public.linkes_identificar_evento_tienda()
returns trigger language plpgsql security definer set search_path='' as $$
declare
  v_id uuid;
  v_nombre text;
begin
  if new.tipo is null or new.tipo not in
    ('menu_view','producto_view','qr_scan','categoria_view') then
    raise exception 'Tipo de evento no admitido.';
  end if;

  select c.id into v_id from public.catalogos c
  where c.user_id=new.user_id and c.tipo_sitio='tienda'
    and (new.catalogo_id is null or c.id=new.catalogo_id);
  if v_id is null then raise exception 'Tienda del evento no válida.'; end if;
  new.catalogo_id := v_id;
  new.entidad_nombre := null;
  if new.entidad_id is not null then
    if new.tipo='producto_view' then
      select p.nombre into v_nombre from public.productos p
      where p.id=new.entidad_id and p.catalogo_id=v_id;
    elsif new.tipo='categoria_view' then
      select c.nombre into v_nombre from public.categorias c
      where c.id=new.entidad_id and c.catalogo_id=v_id;
    else
      raise exception 'Este evento no admite una entidad.';
    end if;
    if v_nombre is null then raise exception 'Entidad del evento no válida.'; end if;
    new.entidad_nombre := left(v_nombre,120);
  end if;
  new.created_at := now();
  return new;
end;
$$;
revoke all on function public.linkes_identificar_evento_tienda()
from public, anon, authenticated;
drop trigger if exists linkes_identificar_evento_tienda on public.estadisticas;
create trigger linkes_identificar_evento_tienda before insert on public.estadisticas
for each row execute function public.linkes_identificar_evento_tienda();

-- Resolver el acceso únicamente para un sitio propiedad de auth.uid().
-- Nunca recibe el ID del propietario desde el navegador.
create or replace function public.linkes_acceso_analitica(p_catalogo_id uuid)
returns text language plpgsql stable security definer set search_path='' as $$
declare
  v_sitio public.catalogos;
  v_vence timestamptz;
  v_cortesia timestamptz;
begin
  if auth.uid() is null then return null; end if;
  select * into v_sitio from public.catalogos
  where id=p_catalogo_id and user_id=auth.uid();
  if not found then return null; end if;
  if v_sitio.tipo_sitio='pagina_web' then
    select vence_el,cortesia_hasta into v_vence,v_cortesia
    from public.perfil_plus_acceso where catalogo_id=v_sitio.id;
    if v_cortesia>now() then return 'cortesia'; end if;
    if v_vence>now() then return 'plus'; end if;
  elsif v_sitio.tipo_sitio='tienda' and v_sitio.pago_inicial_pendiente is false then
    if exists(select 1 from public.accesos_gratis a
      where a.catalogo_id=v_sitio.id and a.user_id=auth.uid() and a.vence_el>now()
    ) then return 'cortesia'; end if;
    if v_sitio.suscripcion_activa is true and (
      v_sitio.subscription_status='active' or
      (v_sitio.subscription_status in ('trial','trialing') and v_sitio.plan_vence_el>now())
    ) then return 'tienda'; end if;
  end if;
  return null;
end;
$$;
revoke all on function public.linkes_acceso_analitica(uuid) from public,anon;
grant execute on function public.linkes_acceso_analitica(uuid) to authenticated;

-- Impedir lectura sin plan y modificaciones directas del histórico.
-- Se conserva INSERT público para los sitios desplegados y el conteo de visitas.
revoke select, update, delete on public.estadisticas from public,anon;
revoke update, delete on public.estadisticas from authenticated;
grant select on public.estadisticas to authenticated;
grant insert on public.estadisticas to anon, authenticated;
drop policy if exists linkes_analitica_lectura_tienda on public.estadisticas;
create policy linkes_analitica_lectura_tienda on public.estadisticas
as restrictive for select to authenticated using (
  estadisticas.user_id=(select auth.uid()) and exists (
    select 1 from public.catalogos c
    where c.user_id=(select auth.uid()) and c.tipo_sitio='tienda'
      and (estadisticas.catalogo_id=c.id or
        (estadisticas.catalogo_id is null and estadisticas.created_at>=c.created_at))
      and public.linkes_acceso_analitica(c.id) is not null
  )
);

drop policy if exists linkes_analitica_lectura_perfil on public.perfil_plus_eventos;
create policy linkes_analitica_lectura_perfil on public.perfil_plus_eventos
as restrictive for select to authenticated using (
  public.linkes_acceso_analitica(catalogo_id) in ('plus','cortesia')
  and exists (select 1 from public.catalogos c
    where c.id=perfil_plus_eventos.catalogo_id and c.tipo_sitio='pagina_web'
      and c.user_id=(select auth.uid()))
);

notify pgrst,'reload schema';
commit;
