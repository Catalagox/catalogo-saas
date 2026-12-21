-- Borra las cuentas revisadas de Supabase Auth. Los registros dependientes pueden eliminarse en cascada.
-- Antes guarda un respaldo. Sustituye SOLO el texto PEGAR_FIRMA por la firma del paso 01.
begin;
create temporary table lote_linkes on commit drop as select u.id,u.email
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
for update of u;
do $$
declare firma text; n int;
begin
select count(*),md5(string_agg(id::text||':'||email,',' order by id)) into n,firma from lote_linkes;
if n=0 or n>129 or firma is distinct from 'PEGAR_FIRMA' then
  raise exception 'Lote sin validar o modificado. Revisa de nuevo el paso 01.';
end if;
end $$;
with borradas as (
delete from auth.users u using lote_linkes l where u.id=l.id
and u.email_confirmed_at is null and u.last_sign_in_at is null
and not exists (select 1 from public.catalogos c where c.user_id=u.id)
returning u.id
)
select count(*) cuentas_eliminadas from borradas;
commit;
