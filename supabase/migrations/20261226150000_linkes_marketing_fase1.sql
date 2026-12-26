-- Fase 1: datos privados, consentimiento voluntario y pruebas individuales.
-- No cambia auth.users, catálogo, Stripe ni activa envíos masivos.
begin;

create table if not exists public.linkes_marketing_preferencias (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  acepta boolean not null,
  version_texto text not null,
  actualizado_el timestamptz not null default now()
);
create table if not exists public.linkes_marketing_consentimientos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  acepta boolean not null,
  version_texto text not null,
  creado_el timestamptz not null default now()
);
create index if not exists linkes_marketing_consentimientos_usuario_idx
  on public.linkes_marketing_consentimientos(user_id, creado_el desc);

create table if not exists public.linkes_marketing_borradores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 100),
  asunto text not null check (char_length(asunto) between 1 and 150),
  titular text not null check (char_length(titular) between 1 and 120),
  mensaje text not null check (char_length(mensaje) between 1 and 1800),
  boton text not null check (char_length(boton) between 1 and 55),
  segmento text not null check (segmento in ('sin_sitio','sin_sitio_inactivos')),
  actualizado_el timestamptz not null default now(),
  creado_el timestamptz not null default now()
);
create table if not exists public.linkes_marketing_pruebas (
  id uuid primary key default gen_random_uuid(),
  borrador_id uuid not null references public.linkes_marketing_borradores(id) on delete restrict,
  asunto text not null,
  estado text not null default 'reservada' check (estado in ('reservada','aceptada','rechazada','incierta')),
  resend_id text,
  creado_el timestamptz not null default now()
);
create index if not exists linkes_marketing_pruebas_fecha_idx on public.linkes_marketing_pruebas(creado_el desc);

alter table public.linkes_marketing_preferencias enable row level security;
alter table public.linkes_marketing_consentimientos enable row level security;
alter table public.linkes_marketing_borradores enable row level security;
alter table public.linkes_marketing_pruebas enable row level security;
revoke all on table public.linkes_marketing_preferencias, public.linkes_marketing_consentimientos,
  public.linkes_marketing_borradores, public.linkes_marketing_pruebas from public, anon, authenticated;
grant select, insert, update on table public.linkes_marketing_preferencias,
  public.linkes_marketing_borradores, public.linkes_marketing_pruebas to service_role;
grant select, insert on table public.linkes_marketing_consentimientos to service_role;

-- La API autentica al titular; la base vuelve a comprobar el correo actual.
-- Nunca se acepta un email ni usuario elegidos por el navegador.
create or replace function public.linkes_marketing_preferencia_v1(p_user_id uuid, p_acepta boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_email text; v_anterior public.linkes_marketing_preferencias%rowtype;
begin
  if p_acepta is null then raise exception 'Preferencia inválida'; end if;
  select lower(trim(email)) into v_email from auth.users
    where id=p_user_id and email_confirmed_at is not null and email is not null and length(trim(email))>0;
  if v_email is null then raise exception 'Correo no verificado'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text, 7261226));
  select * into v_anterior from public.linkes_marketing_preferencias where user_id=p_user_id;
  if found and v_anterior.email=v_email and v_anterior.acepta=p_acepta
      and v_anterior.version_texto='2026-12-26-v1' then return p_acepta; end if;
  insert into public.linkes_marketing_preferencias(user_id,email,acepta,version_texto,actualizado_el)
    values(p_user_id,v_email,p_acepta,'2026-12-26-v1',now())
    on conflict(user_id) do update set email=excluded.email, acepta=excluded.acepta,
      version_texto=excluded.version_texto, actualizado_el=excluded.actualizado_el;
  insert into public.linkes_marketing_consentimientos(user_id,email,acepta,version_texto)
    values(p_user_id,v_email,p_acepta,'2026-12-26-v1');
  return p_acepta;
end;
$$;

-- Resultados agregados solamente. No son listas de destinatarios ni prueba de nunca haber pagado.
create or replace function public.linkes_marketing_resumen_v1()
returns jsonb language sql stable security definer set search_path = '' as $$
with base as (
 select u.id, u.last_sign_in_at,
   u.email_confirmed_at is not null and nullif(trim(u.email),'') is not null as confirmado,
   not exists(select 1 from public.catalogos c where c.user_id=u.id) as sin_sitio,
   not exists(select 1 from public.payments p where p.user_id=u.id)
    and not exists(select 1 from public.subscriptions s where s.user_id=u.id) as sin_registro,
   exists(select 1 from public.linkes_marketing_preferencias m where m.user_id=u.id
       and m.email=lower(trim(u.email)) and m.acepta and m.version_texto='2026-12-26-v1') as permiso
 from auth.users u
), grupos as (
 select *, confirmado and sin_sitio and sin_registro as candidato,
   last_sign_in_at is null or last_sign_in_at<now()-interval '30 days' as inactivo
 from base
)
select jsonb_build_object(
 'total', count(*),
 'sin_sitio', count(*) filter(where sin_sitio),
 'candidatos', count(*) filter(where candidato),
 'inactivos', count(*) filter(where candidato and inactivo),
 'permisos', count(*) filter(where confirmado and permiso),
 'candidatos_con_permiso', count(*) filter(where candidato and permiso),
 'inactivos_con_permiso', count(*) filter(where candidato and inactivo and permiso)
) from grupos;
$$;

-- Reserva atómica: máximo 5 intentos de prueba en 24 h y un intento cada 15 s.
-- Una reserva incierta no se reenvía automáticamente.
create or replace function public.linkes_marketing_reservar_prueba_v1(p_borrador uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_borrador public.linkes_marketing_borradores%rowtype; v_id uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(726122615);
  if (select count(*) from public.linkes_marketing_pruebas where creado_el>now()-interval '24 hours')>=5
     or exists(select 1 from public.linkes_marketing_pruebas where creado_el>now()-interval '15 seconds')
     then return jsonb_build_object('limitado',true); end if;
  select * into v_borrador from public.linkes_marketing_borradores where id=p_borrador;
  if not found then return null; end if;
  insert into public.linkes_marketing_pruebas(borrador_id,asunto) values(p_borrador,v_borrador.asunto)
    returning id into v_id;
  return jsonb_build_object('id',v_id,'borrador',to_jsonb(v_borrador));
end;
$$;

revoke all on function public.linkes_marketing_preferencia_v1(uuid,boolean),
 public.linkes_marketing_resumen_v1(), public.linkes_marketing_reservar_prueba_v1(uuid)
 from public, anon, authenticated;
grant execute on function public.linkes_marketing_preferencia_v1(uuid,boolean),
 public.linkes_marketing_resumen_v1(), public.linkes_marketing_reservar_prueba_v1(uuid)
 to service_role;
commit;
