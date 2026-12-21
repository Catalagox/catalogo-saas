-- Solo lectura. Estos indicios pueden aparecer en direcciones legítimas.
select u.email, u.created_at at time zone 'America/Argentina/Buenos_Aires' alta_ar,
u.last_sign_in_at ultimo_ingreso,
exists (select 1 from public.catalogos c where c.user_id=u.id) tiene_sitio
from auth.users u where u.email_confirmed_at is not null and u.deleted_at is null
and (lower(split_part(u.email,'@',2)) in ('gmail.con','123gmail.com','vtext.com','tmomail.net','koboywin.com')
or (lower(split_part(u.email,'@',2))='gmail.com' and split_part(u.email,'@',1) like '%.%.%.%')
or lower(u.email) like '%temp%')
order by u.created_at desc;
