-- Ejecutar SOLO después de desplegar la versión que usa createAdminClient
-- para consultar y guardar los clientes Stripe. No habilita multisitio.
begin;

-- Conserva el acceso a las columnas que utilizan las páginas públicas y el panel.
-- Los identificadores Stripe y el bloqueo de alta quedan reservados al servidor.
revoke select on public.catalogos from public, anon, authenticated;
revoke select (stripe_customer_id, stripe_subscription_id, stripe_price_id,
               bloqueo_alta_tienda)
on public.catalogos from public, anon, authenticated;

grant select (
  id, user_id, nombre, created_at, slug, logo, estilo_menu,
  color_primario, color_fondo, color_header, color_footer, color_texto,
  color_precio, color_hamburguesa, color_tarjeta, color_categoria, color_lupa,
  whatsapp, mostrar_boton_whatsapp, mensaje_whatsapp,
  instagram, facebook, tiktok, youtube, plan_vence_el,
  subscription_status, suscripcion_activa, color_text_header, color_border_header,
  pais_code, color_fondo_categoria, color_texto_categoria, color_border_categoria,
  plan_tipo, plan_intervalo, plantilla_id, configuracion_publicada,
  configuracion_borrador, publicada, tipo_sitio, pago_inicial_pendiente,
  formato_enlace_publico, dominio_enlace_publico
) on public.catalogos to anon, authenticated;

-- No modifica filas existentes. Las altas de usuarios siempre empiezan sin pago;
-- las operaciones privilegiadas del servidor mantienen el flujo de Stripe.
create or replace function public.linkes_proteger_facturacion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.stripe_customer_id := null;
    new.stripe_subscription_id := null;
    new.stripe_price_id := null;
    new.bloqueo_alta_tienda := null;
    new.plan_tipo := null;
    new.plan_intervalo := null;
    new.plan_vence_el := null;
    new.suscripcion_activa := false;
    new.pago_inicial_pendiente := (new.tipo_sitio = 'tienda');
    new.subscription_status :=
      case when new.tipo_sitio = 'tienda' then 'incomplete' else 'trial' end;
    return new;
  end if;

  if new.id is distinct from old.id
    or new.user_id is distinct from old.user_id
    or new.tipo_sitio is distinct from old.tipo_sitio
    or new.stripe_customer_id is distinct from old.stripe_customer_id
    or new.stripe_subscription_id is distinct from old.stripe_subscription_id
    or new.stripe_price_id is distinct from old.stripe_price_id
    or new.plan_tipo is distinct from old.plan_tipo
    or new.plan_intervalo is distinct from old.plan_intervalo
    or new.plan_vence_el is distinct from old.plan_vence_el
    or new.subscription_status is distinct from old.subscription_status
    or new.suscripcion_activa is distinct from old.suscripcion_activa
    or new.pago_inicial_pendiente is distinct from old.pago_inicial_pendiente
    or new.bloqueo_alta_tienda is distinct from old.bloqueo_alta_tienda then
    raise exception using errcode = '42501',
      message = 'La facturación y el tipo de sitio se gestionan desde el servidor.';
  end if;
  return new;
end;
$$;

drop trigger if exists linkes_proteger_facturacion on public.catalogos;
create trigger linkes_proteger_facturacion
before insert or update on public.catalogos
for each row execute function public.linkes_proteger_facturacion();

-- La administración consulta las estadísticas con service_role.
-- Los usuarios solo pueden leer las propias. Las visitas públicas conservan INSERT.
drop policy if exists "Permitir leer estadisticas" on public.estadisticas;
create policy "Permitir leer estadisticas" on public.estadisticas
for select to authenticated
using (user_id = (select auth.uid()));

-- Verificación: ante privilegios heredados inesperados se revierte todo el bloque.
do $$
begin
  if exists (
    select 1
    from (values ('anon'), ('authenticated')) r(rol)
    cross join (values ('stripe_customer_id'), ('stripe_subscription_id'),
                       ('stripe_price_id'), ('bloqueo_alta_tienda')) c(columna)
    where has_column_privilege(r.rol::name, 'public.catalogos', c.columna::text, 'SELECT')
  ) then
    raise exception 'Hay permisos de lectura de facturacion heredados. Migracion cancelada.';
  end if;
end;
$$;

notify pgrst, 'reload schema';
commit;
