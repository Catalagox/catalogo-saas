-- Fase 2: envío manual y gradual, solo a consentimiento explícito y revisión de pagos.
-- No da permisos de marketing a ningún usuario ni realiza envíos por sí misma.
begin;
create table if not exists public.linkes_marketing_revision (
 user_id uuid primary key references auth.users(id) on delete cascade,
 email text not null,
 decision text not null check(decision in ('sin_pago_encontrado','excluir')),
 revisado_el timestamptz not null default now()
);
create table if not exists public.linkes_marketing_supresiones (
 email text primary key,
 motivo text not null check(motivo in ('baja','rebote','queja')),
 actualizado_el timestamptz not null default now()
);
create table if not exists public.linkes_marketing_campanas (
 id uuid primary key default gen_random_uuid(),
 borrador_id uuid not null unique references public.linkes_marketing_borradores(id) on delete restrict,
 contenido jsonb not null,
 estado text not null default 'preparada' check(estado in ('preparada','activa','pausada','finalizada','cancelada')),
 creado_el timestamptz not null default now(),
 razon_pausa text
);
create table if not exists public.linkes_marketing_envios (
 id uuid primary key default gen_random_uuid(),
 campana_id uuid not null references public.linkes_marketing_campanas(id) on delete restrict,
 user_id uuid references auth.users(id) on delete set null,
 email text not null,
 token_baja uuid not null unique default gen_random_uuid(),
 estado text not null default 'pendiente' check(estado in ('pendiente','procesando','aceptada','rechazada','incierta','omitida')),
 intento_el timestamptz,
 resend_id text unique,
 entregado_el timestamptz,
 rebote_el timestamptz,
 queja_el timestamptz,
 fallo_el timestamptz,
 baja_el timestamptz,
 creado_el timestamptz not null default now(),
 unique(campana_id,email), unique(campana_id,user_id)
);
create index if not exists linkes_marketing_envios_intento_idx on public.linkes_marketing_envios(intento_el);
create index if not exists linkes_marketing_envios_campana_idx on public.linkes_marketing_envios(campana_id,estado);
create table if not exists public.linkes_marketing_eventos (
 evento_id text primary key,
 tipo text not null,
 envio_id uuid not null references public.linkes_marketing_envios(id) on delete cascade,
 creado_el timestamptz not null default now()
);
create table if not exists public.linkes_marketing_estado_webhook (
 singleton boolean primary key check(singleton),
 verificado_el timestamptz not null,
 huella text not null check(huella ~ '^[a-f0-9]{64}$')
);
alter table public.linkes_marketing_revision enable row level security;
alter table public.linkes_marketing_supresiones enable row level security;
alter table public.linkes_marketing_campanas enable row level security;
alter table public.linkes_marketing_envios enable row level security;
alter table public.linkes_marketing_eventos enable row level security;
alter table public.linkes_marketing_estado_webhook enable row level security;
revoke all on table public.linkes_marketing_revision, public.linkes_marketing_supresiones,
 public.linkes_marketing_campanas,public.linkes_marketing_envios,public.linkes_marketing_eventos,
 public.linkes_marketing_estado_webhook from public,anon,authenticated;
grant select on table public.linkes_marketing_revision, public.linkes_marketing_supresiones,
 public.linkes_marketing_campanas,public.linkes_marketing_envios,public.linkes_marketing_eventos,
 public.linkes_marketing_estado_webhook to service_role;

-- Nunca se trata la ausencia de registros como prueba de que nunca pagó.
-- La revisión manual caduca a las 72 horas. Un nuevo sitio, pago, email o baja bloquea el envío.
create or replace function public.linkes_marketing_candidatos_v2(p_segmento text)
returns table(user_id uuid,email text,revision text,revisado_el timestamptz)
language sql stable security definer set search_path='' as $$
 select u.id,lower(trim(u.email)),r.decision,r.revisado_el
 from auth.users u
 join public.linkes_marketing_preferencias p on p.user_id=u.id and p.acepta
  and p.version_texto='2026-12-26-v1' and p.email=lower(trim(u.email))
 left join public.linkes_marketing_revision r on r.user_id=u.id and r.email=p.email
 where p_segmento in ('sin_sitio','sin_sitio_inactivos')
 and u.email_confirmed_at is not null and nullif(trim(u.email),'') is not null
 and (p_segmento='sin_sitio' or u.last_sign_in_at is null or u.last_sign_in_at<now()-interval '30 days')
 and not exists(select 1 from public.catalogos c where c.user_id=u.id)
 and not exists(select 1 from public.payments q where q.user_id=u.id)
 and not exists(select 1 from public.subscriptions s where s.user_id=u.id)
 and not exists(select 1 from public.linkes_marketing_supresiones x where x.email=p.email
   and (x.motivo<>'baja' or x.actualizado_el>=p.actualizado_el));
$$;

create or replace function public.linkes_marketing_revisar_v2(p_user uuid,p_decision text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_email text;
begin
 if p_decision not in ('sin_pago_encontrado','excluir') or p_decision is null then return false; end if;
 select c.email into v_email from public.linkes_marketing_candidatos_v2('sin_sitio') c where c.user_id=p_user;
 if v_email is null then return false; end if;
 insert into public.linkes_marketing_revision(user_id,email,decision,revisado_el)
 values(p_user,v_email,p_decision,now()) on conflict(user_id) do update
 set email=excluded.email,decision=excluded.decision,revisado_el=excluded.revisado_el;
 return true;
end;
$$;

-- Copia inmutable y selección única por borrador (evita relanzamiento accidental).
create or replace function public.linkes_marketing_crear_campana_v2(p_borrador uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare b public.linkes_marketing_borradores%rowtype; c uuid; n integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(726122616);
 select id into c from public.linkes_marketing_campanas where borrador_id=p_borrador;
 if c is not null then return jsonb_build_object('error','existente','id',c); end if;
 select * into b from public.linkes_marketing_borradores where id=p_borrador;
 if not found then return jsonb_build_object('error','borrador'); end if;
 -- La prueba aceptada debe corresponder al borrador tal como está actualmente.
 if not exists(select 1 from public.linkes_marketing_pruebas t where t.borrador_id=b.id and t.estado='aceptada'
    and t.creado_el>=b.actualizado_el) then return jsonb_build_object('error','prueba'); end if;
 insert into public.linkes_marketing_campanas(borrador_id,contenido) values(b.id,to_jsonb(b)) returning id into c;
 insert into public.linkes_marketing_envios(campana_id,user_id,email)
 select distinct on (a.email) c,a.user_id,a.email
 from public.linkes_marketing_candidatos_v2(b.segmento) a
 where a.revision='sin_pago_encontrado' and a.revisado_el>now()-interval '72 hours'
 order by a.email,a.user_id;
 get diagnostics n=row_count;
 if n=0 then delete from public.linkes_marketing_campanas where id=c; return jsonb_build_object('error','sin_destinatarios'); end if;
 return jsonb_build_object('id',c,'cantidad',n);
end;
$$;

create or replace function public.linkes_marketing_estado_v2(p_campana uuid,p_estado text,p_huella text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(726122616);
 if p_estado not in ('activa','pausada','cancelada') or p_estado is null then return false; end if;
 if p_estado='activa' and not exists(select 1 from public.linkes_marketing_estado_webhook where huella=p_huella and verificado_el>now()-interval '7 days') then return false; end if;
 update public.linkes_marketing_campanas set estado=p_estado,razon_pausa=case when p_estado='pausada' then 'Pausa manual' else null end
 where id=p_campana and estado not in ('cancelada','finalizada')
 and (p_estado<>'activa' or not exists(select 1 from public.linkes_marketing_envios e where e.campana_id=p_campana and
   (e.estado in ('procesando','incierta','rechazada') or e.rebote_el is not null or e.queja_el is not null or e.fallo_el is not null)));
 return found;
end;
$$;

-- Un solo intento en vuelo global, sin reintentos automáticos. Máximo 10/24h por defecto desde API (tope 30).
-- Revalidación de elegibilidad en cada reserva; la ventana inevitable entre reserva y proveedor es mínima.
create or replace function public.linkes_marketing_reservar_envio_v2(p_campana uuid,p_limite int,p_huella text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.linkes_marketing_campanas%rowtype; e public.linkes_marketing_envios%rowtype;
begin
 perform pg_catalog.pg_advisory_xact_lock(726122616);
 if p_limite is null or p_limite<1 or p_limite>30 then return jsonb_build_object('error','limite'); end if;
 update public.linkes_marketing_campanas a set estado='pausada',razon_pausa='Intento sin confirmar; revisar Resend'
 where a.estado='activa' and exists(select 1 from public.linkes_marketing_envios z where z.campana_id=a.id and z.estado='procesando' and z.intento_el<now()-interval '2 minutes');
 update public.linkes_marketing_envios set estado='incierta' where estado='procesando' and intento_el<now()-interval '2 minutes';
 if not exists(select 1 from public.linkes_marketing_estado_webhook where huella=p_huella and verificado_el>now()-interval '7 days') then return jsonb_build_object('error','webhook'); end if;
 if exists(select 1 from public.linkes_marketing_envios where estado='procesando') then return jsonb_build_object('error','ocupado'); end if;
 select * into c from public.linkes_marketing_campanas where id=p_campana and estado='activa';
 if not found then return jsonb_build_object('error','pausada'); end if;
 -- Una revisión caducada, exclusión o baja deja fuera al destinatario. No se añade a nadie nuevo a una campaña ya preparada.
 update public.linkes_marketing_envios a set estado='omitida'
 where a.campana_id=c.id and estado='pendiente'
 and not exists(select 1 from public.linkes_marketing_candidatos_v2(c.contenido->>'segmento') q
  where q.user_id=a.user_id and q.email=a.email and q.revision='sin_pago_encontrado' and q.revisado_el>now()-interval '72 hours');
 select * into e from public.linkes_marketing_envios where campana_id=c.id and estado='pendiente' order by creado_el,id limit 1 for update;
 if not found then
   update public.linkes_marketing_campanas set estado='finalizada' where id=c.id;
   return jsonb_build_object('fin',true);
 end if;
 if (select count(*) from public.linkes_marketing_envios where intento_el>now()-interval '24 hours')>=p_limite
  then return jsonb_build_object('error','limite'); end if;
 update public.linkes_marketing_envios set estado='procesando',intento_el=now() where id=e.id;
 return jsonb_build_object('id',e.id,'email',e.email,'token',e.token_baja,'contenido',c.contenido);
end;
$$;

create or replace function public.linkes_marketing_resultado_v2(p_envio uuid,p_estado text,p_resend_id text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_campana uuid; v_estado text; v_provider text;
begin
 if p_estado not in ('aceptada','rechazada','incierta') or p_estado is null then return false; end if;
 if p_estado='aceptada' and (p_resend_id is null or length(p_resend_id)>128) then return false; end if;
 perform pg_catalog.pg_advisory_xact_lock(726122616);
 select campana_id,estado,resend_id into v_campana,v_estado,v_provider from public.linkes_marketing_envios where id=p_envio for update;
 if not found then return false; end if;
 -- Si el webhook llegó primero, su confirmación prevalece.
 if v_estado='aceptada' then return p_resend_id is null or v_provider=p_resend_id; end if;
 if v_estado not in ('procesando','incierta') then return false; end if;
 update public.linkes_marketing_envios set estado=p_estado,resend_id=case when p_estado='aceptada' then p_resend_id else null end where id=p_envio;
 if p_estado<>'aceptada' then
  update public.linkes_marketing_campanas set estado='pausada',razon_pausa='Respuesta de envío no confirmada; revisar Resend'
   where id=v_campana and estado='activa';
 end if;
 return true;
end;
$$;

-- La baja usa un token aleatorio opaco. GET nunca ejecuta esta función.
create or replace function public.linkes_marketing_baja_v2(p_token uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare e public.linkes_marketing_envios%rowtype; u record;
begin
 perform pg_catalog.pg_advisory_xact_lock(726122616);
 select * into e from public.linkes_marketing_envios where token_baja=p_token and intento_el is not null for update;
 if not found then return false; end if;
 insert into public.linkes_marketing_supresiones(email,motivo,actualizado_el) values(e.email,'baja',now())
 on conflict(email) do update set actualizado_el=excluded.actualizado_el
 where public.linkes_marketing_supresiones.motivo='baja';
 for u in select user_id from public.linkes_marketing_preferencias where email=e.email order by user_id loop
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u.user_id::text,7261226));
  update public.linkes_marketing_preferencias set acepta=false,actualizado_el=now() where user_id=u.user_id and email=e.email and acepta;
  if found then insert into public.linkes_marketing_consentimientos(user_id,email,acepta,version_texto)
   values(u.user_id,e.email,false,'2026-12-26-v1'); end if;
 end loop;
 update public.linkes_marketing_envios set baja_el=coalesce(baja_el,now()) where id=e.id;
 return true;
end;
$$;

-- La ruta HTTP verifica firma antes de llamar aquí. Sólo eventos de la campaña, no de auth u otros dominios.
-- Tags permiten asociar una entrega que llega antes de la respuesta de la API.
create or replace function public.linkes_marketing_evento_v2(p_evento text,p_tipo text,p_resend_id text,p_email text,p_envio uuid,p_prueba boolean,p_huella text)
returns boolean language plpgsql security definer set search_path='' as $$
declare e public.linkes_marketing_envios%rowtype;
begin
 if p_evento is null or length(p_evento)>200 or p_resend_id is null or length(p_resend_id)>128 or p_email is null or
  p_tipo not in ('email.sent','email.delivered','email.bounced','email.complained','email.failed','email.suppressed') then return false; end if;
 perform pg_catalog.pg_advisory_xact_lock(726122616);
 if p_prueba then
   if p_huella is null or p_huella !~ '^[a-f0-9]{64}$' then return false; end if;
   if p_tipo='email.delivered' then
    if not exists(select 1 from public.linkes_marketing_pruebas where resend_id=p_resend_id and estado='aceptada') then return false; end if;
    insert into public.linkes_marketing_estado_webhook(singleton,verificado_el,huella) values(true,now(),p_huella)
    on conflict(singleton) do update set verificado_el=excluded.verificado_el,huella=excluded.huella;
   end if;
   return true;
 end if;
 select * into e from public.linkes_marketing_envios where id=p_envio and email=lower(trim(p_email))
  and intento_el is not null and (resend_id is null or resend_id=p_resend_id) for update;
 if not found then return false; end if;
 insert into public.linkes_marketing_eventos(evento_id,tipo,envio_id) values(p_evento,p_tipo,e.id) on conflict do nothing;
 if not found then return true; end if;
 update public.linkes_marketing_envios set estado='aceptada',resend_id=p_resend_id,
  entregado_el=case when p_tipo='email.delivered' then coalesce(entregado_el,now()) else entregado_el end,
  rebote_el=case when p_tipo='email.bounced' then coalesce(rebote_el,now()) else rebote_el end,
  queja_el=case when p_tipo='email.complained' then coalesce(queja_el,now()) else queja_el end,
  fallo_el=case when p_tipo in ('email.failed','email.suppressed') then coalesce(fallo_el,now()) else fallo_el end
 where id=e.id;
 if p_tipo in ('email.bounced','email.complained','email.suppressed') then
  insert into public.linkes_marketing_supresiones(email,motivo) values(e.email,case when p_tipo='email.complained' then 'queja' else 'rebote' end)
  on conflict(email) do update set motivo=case when public.linkes_marketing_supresiones.motivo='queja' or excluded.motivo='queja' then 'queja' else 'rebote' end,actualizado_el=now();
 end if;
 if p_tipo in ('email.bounced','email.complained','email.failed','email.suppressed') then
  update public.linkes_marketing_campanas set estado='pausada',razon_pausa='Incidencia de entrega: revisar Resend'
  where id=e.campana_id and estado='activa';
 end if;
 return true;
end;
$$;

create or replace function public.linkes_marketing_campanas_v2(p_huella text)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('webhook',(select verificado_el from public.linkes_marketing_estado_webhook where singleton and huella=p_huella and verificado_el>now()-interval '7 days'),
 'intentos_24h',(select count(*) from public.linkes_marketing_envios where intento_el>now()-interval '24 hours'),
 'campanas',coalesce((select jsonb_agg(to_jsonb(q) order by q.creado_el desc) from (
 select c.id,c.borrador_id,c.estado,c.razon_pausa,c.creado_el,c.contenido->>'nombre' as nombre,c.contenido->>'asunto' as asunto,
 count(e.id) as total,count(*) filter(where e.estado='pendiente') as pendientes,
 count(*) filter(where e.estado='aceptada') as aceptadas,count(*) filter(where e.entregado_el is not null) as entregadas,
 count(*) filter(where e.rebote_el is not null) as rebotes,count(*) filter(where e.queja_el is not null) as quejas,
 count(*) filter(where e.fallo_el is not null or e.estado in ('rechazada','incierta','procesando')) as incidencias,
 count(*) filter(where e.estado='omitida') as omitidas,count(*) filter(where e.baja_el is not null) as bajas
 from public.linkes_marketing_campanas c left join public.linkes_marketing_envios e on e.campana_id=c.id
 group by c.id order by c.creado_el desc limit 100) q),'[]'::jsonb));
$$;

revoke all on function public.linkes_marketing_candidatos_v2(text),public.linkes_marketing_revisar_v2(uuid,text),
 public.linkes_marketing_crear_campana_v2(uuid),public.linkes_marketing_estado_v2(uuid,text,text),
 public.linkes_marketing_reservar_envio_v2(uuid,int,text),public.linkes_marketing_resultado_v2(uuid,text,text),
 public.linkes_marketing_baja_v2(uuid),public.linkes_marketing_evento_v2(text,text,text,text,uuid,boolean,text),public.linkes_marketing_campanas_v2(text)
 from public,anon,authenticated;
grant execute on function public.linkes_marketing_candidatos_v2(text),public.linkes_marketing_revisar_v2(uuid,text),
 public.linkes_marketing_crear_campana_v2(uuid),public.linkes_marketing_estado_v2(uuid,text,text),
 public.linkes_marketing_reservar_envio_v2(uuid,int,text),public.linkes_marketing_resultado_v2(uuid,text,text),
 public.linkes_marketing_baja_v2(uuid),public.linkes_marketing_evento_v2(text,text,text,text,uuid,boolean,text),public.linkes_marketing_campanas_v2(text)
 to service_role;
commit;
