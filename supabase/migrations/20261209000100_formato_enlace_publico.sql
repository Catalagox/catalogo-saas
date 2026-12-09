alter table public.catalogos
  add column if not exists formato_enlace_publico text not null default 'ruta'
  check (formato_enlace_publico in ('ruta', 'subdominio'));
