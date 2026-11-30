begin;
alter table public.catalogos add column if not exists bloqueo_alta_tienda uuid;

create or replace function public.proteger_bloqueo_alta_tienda()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
    and new.bloqueo_alta_tienda is distinct from old.bloqueo_alta_tienda then
    raise exception 'El acceso al pago se gestiona desde el servidor.';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_bloqueo_alta_tienda on public.catalogos;
create trigger proteger_bloqueo_alta_tienda before update on public.catalogos
for each row execute function public.proteger_bloqueo_alta_tienda();

notify pgrst, 'reload schema';
commit;
