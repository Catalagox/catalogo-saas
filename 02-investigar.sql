-- Solo lectura. Revisar en privado. No compartir correos ni identificadores.
with sin_sitio as (
 select u.id,u.email,u.created_at,u.email_confirmed_at,u.last_sign_in_at,
 u.raw_app_meta_data->>'provider' as proveedor,
 case when lower(split_part(u.email,'@',2)) in ('gmail.com','googlemail.com')
 then replace(lower(split_part(split_part(u.email,'@',1),'+',1)),'.','') end as buzon
 from auth.users u
 where not exists(select 1 from public.catalogos c where c.user_id=u.id)
)
select id,email,created_at at time zone 'America/Argentina/Buenos_Aires' as alta_argentina,
 proveedor,email_confirmed_at is not null as confirmado,last_sign_in_at as ultimo_ingreso,
 case when buzon<>'' then count(*) over(partition by buzon) end as cuentas_sin_sitio_mismo_buzon_gmail
from sin_sitio order by alta_argentina desc;
