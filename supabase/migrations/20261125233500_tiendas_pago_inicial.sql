begin;

alter table public.catalogos add column if not exists pago_inicial_pendiente boolean not null default false;

create or replace function public.proteger_pago_inicial_tienda()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and (
    new.pago_inicial_pendiente is distinct from old.pago_inicial_pendiente
    or (old.pago_inicial_pendiente and (
      new.subscription_status is distinct from old.subscription_status
      or new.suscripcion_activa is distinct from old.suscripcion_activa
      or new.plan_vence_el is distinct from old.plan_vence_el
      or new.stripe_subscription_id is distinct from old.stripe_subscription_id
      or new.tipo_sitio is distinct from old.tipo_sitio
    ))
  ) then
    raise exception 'El pago inicial se verifica desde el servidor.';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_pago_inicial_tienda on public.catalogos;
create trigger proteger_pago_inicial_tienda before update on public.catalogos
for each row execute function public.proteger_pago_inicial_tienda();


create or replace function public.crear_tienda_con_plantilla(
  p_nombre text,
  p_pais_code text,
  p_plantilla text,
  p_config jsonb,
  p_version_config integer
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_nombre text := btrim(p_nombre);
  v_pais_code text := upper(btrim(p_pais_code));
  v_catalogo_id uuid;
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesión para crear tu tienda.';
  end if;
  if v_nombre is null or char_length(v_nombre) < 3 then
    raise exception 'El nombre debe tener al menos 3 caracteres.';
  end if;
  if char_length(v_nombre) > 80 then
    raise exception 'El nombre no puede superar 80 caracteres.';
  end if;
  if v_pais_code is null or v_pais_code !~ '^[A-Z]{2}$' then
    raise exception 'El país seleccionado no es válido.';
  end if;
  if p_plantilla is null or p_plantilla not in ('clasica', 'moderna')
     or jsonb_typeof(p_config) is distinct from 'object'
     or octet_length(p_config::text) > 65536
     or p_version_config is null or p_version_config < 1 then
    raise exception 'La plantilla seleccionada no está disponible.';
  end if;

  insert into public.catalogos (
    user_id, nombre, pais_code, tipo_sitio,
    plan_vence_el, subscription_status, suscripcion_activa, pago_inicial_pendiente
  )
  values (
    v_user_id, v_nombre, v_pais_code, 'tienda',
    null, 'incomplete', false, true
  )
  on conflict (user_id) do nothing
  returning id into v_catalogo_id;

  if v_catalogo_id is null then
    raise exception using errcode = '23505',
      message = 'Ya existe un sitio asociado con esta cuenta.';
  end if;

  insert into public.categorias (user_id, catalogo_id, nombre)
  select v_user_id, v_catalogo_id, 'General'
  where not exists (
    select 1 from public.categorias where catalogo_id = v_catalogo_id
  );

  update public.tienda_diseno_borrador
  set plantilla = p_plantilla,
      config = p_config,
      version_config = p_version_config
  where catalogo_id = v_catalogo_id;

  if not found then
    raise exception 'No se pudo preparar el borrador de la tienda.';
  end if;

  return v_catalogo_id;
end;
$$;

revoke all on function public.crear_tienda_con_plantilla(text, text, text, jsonb, integer)
  from public, anon, authenticated;
grant execute on function public.crear_tienda_con_plantilla(text, text, text, jsonb, integer)
  to authenticated;

notify pgrst, 'reload schema';
commit;
