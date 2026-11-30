begin;

update public.plantillas_pagina
set bloques = $json$[
  {"id":"perfil-titulo","tipo":"titulo","texto":"Mi negocio","estilo":"perfil-enlaces"},
  {"id":"perfil-descripcion","tipo":"texto","texto":"Encuentra aqu\u00ed mis redes y formas de contacto."},
  {"id":"perfil-whatsapp","tipo":"enlace","texto":"WhatsApp","icono":"whatsapp","url":""},
  {"id":"perfil-instagram","tipo":"enlace","texto":"Instagram","icono":"instagram","url":""},
  {"id":"perfil-tiktok","tipo":"enlace","texto":"TikTok","icono":"tiktok","url":""},
  {"id":"perfil-facebook","tipo":"enlace","texto":"Facebook","icono":"facebook","url":""},
  {"id":"perfil-youtube","tipo":"enlace","texto":"YouTube","icono":"youtube","url":""},
  {"id":"perfil-web","tipo":"enlace","texto":"Mi sitio web","icono":"web","url":""},
  {"id":"perfil-mapa","tipo":"enlace","texto":"C\u00f3mo llegar","icono":"mapa","url":""}
]$json$::jsonb
where id = 'perfil-enlaces';

commit;
