import { obtenerFotoPerfil, type BloqueSitio, type DisenoPerfil } from "./bloques";
import { imagenBienvenida, obtenerImagenGaleria } from "./galeria";

export function imagenPortadaBienvenida(diseno: DisenoPerfil, plusActivo: boolean) {
  return obtenerFotoPerfil({ fotoPlus: diseno.fotoPlus }, plusActivo)
    ?? (obtenerImagenGaleria(diseno.imagenGaleria) ?? imagenBienvenida).archivo;
}

export const serviciosEjemploBienvenida = [
  { texto: "Consulta inicial", descripcionServicio: "Cuéntame qué necesitas y revisemos juntos cuál es el mejor punto de partida.", icono: "whatsapp" },
  { texto: "Asesoría a medida", descripcionServicio: "Recibe recomendaciones concretas para avanzar según tus objetivos y presupuesto.", icono: "agenda" },
  { texto: "Propuesta a medida", descripcionServicio: "Conoce el alcance, los plazos y el costo antes de comenzar tu proyecto.", icono: "estrella" },
  { texto: "Seguimiento", descripcionServicio: "Resuelve tus dudas y ajusta los próximos pasos durante el proyecto.", icono: "correo" },
] as const;

export function crearBloquesBienvenida(): BloqueSitio[] {
  return [
    { id: "bienvenida-titulo", tipo: "titulo", estilo: "bienvenida-servicios", texto: "Bienvenidos a mi sitio",
      disenoPerfil: { imagenGaleria: "retrato-profesional", titulosBienvenidaEditables: true } },
    { id: "bienvenida-marca", tipo: "titulo", rol: "marca", texto: "Emely Mejia" },
    { id: "bienvenida-descripcion", tipo: "texto", texto: "Soy diseñadora de interiores. Te ayudo a transformar tu hogar con ideas prácticas, materiales cálidos y un diseño pensado para tu forma de vivir." },
    { id: "bienvenida-cta", tipo: "enlace", icono: "whatsapp", texto: "Solicitar cotización" },
    { id: "bienvenida-titulo-servicios", tipo: "titulo", rol: "titulo-servicios", texto: "Nuestros servicios" },
    ...serviciosEjemploBienvenida.map((servicio, i): BloqueSitio =>
      ({ id: `bienvenida-servicio-${i}`, tipo: "titulo", rol: "servicio", ...servicio })),
    { id: "bienvenida-titulo-redes", tipo: "titulo", rol: "titulo-redes", texto: "Nuestras redes sociales" },
    ...["Instagram", "Facebook", "TikTok", "YouTube", "LinkedIn", "WhatsApp"].map((texto): BloqueSitio =>
      ({ id: `bienvenida-red-${texto.toLowerCase()}`, tipo: "enlace", rol: "red-social", icono: texto.toLowerCase(), texto })),

  ];
}

export function obtenerContenidoBienvenida(bloques: BloqueSitio[]) {
  const titulo = bloques.find((bloque) => bloque.tipo === "titulo" && !bloque.rol);
  const marca = bloques.find((bloque) => bloque.rol === "marca");
  const descripcion = bloques.find((bloque) => bloque.tipo === "texto");
  const servicios = bloques.filter((bloque) => bloque.rol === "servicio");
  const enlaces = bloques.filter((bloque) => bloque.tipo === "enlace" && bloque.rol !== "red-social");
  const redes = bloques.filter((bloque) => bloque.tipo === "enlace" && bloque.rol === "red-social");
  const tituloServicios = bloques.find((bloque) => bloque.rol === "titulo-servicios");
  const tituloRedes = bloques.find((bloque) => bloque.rol === "titulo-redes");
  return { titulo, marca, descripcion, servicios, enlaces, redes, tituloServicios, tituloRedes };
}
