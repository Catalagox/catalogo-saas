-- Solo lectura. Verifica aquí los correos, sin compartir la lista.
with candidatos as (select u.id,u.email,u.created_at
from auth.users u
where u.email is not null and u.email_confirmed_at is null
  and u.phone_confirmed_at is null and u.last_sign_in_at is null
  and u.created_at < timestamptz '2026-12-17 11:38:00-03'
  and u.deleted_at is null and u.invited_at is null
  and coalesce(u.is_anonymous,false)=false and not coalesce(u.is_super_admin,false)
  and u.role = 'authenticated'
  and coalesce(u.raw_app_meta_data->>'provider','email')='email'
  and not exists (select 1 from auth.identities i where i.user_id=u.id and i.provider <> 'email')
  and not exists (select 1 from public.catalogos c where c.user_id=u.id)
  and not exists (select 1 from storage.objects o where o.owner_id=u.id::text)
  and not exists (select 1 from auth.sessions s where s.user_id=u.id)
), resultado as (
select count(*) total,md5(string_agg(id::text||':'||email,',' order by id)) firma from candidatos
)
select total, firma, email, created_at at time zone 'America/Argentina/Buenos_Aires' alta_ar
from resultado left join candidatos on true order by created_at desc;
