export const galeriaPlantillas = [
  { id: "estudio-oliva", nombre: "Sala de Estudio Oliva", archivo: "/plantillas/galeria/estudio-oliva.webp" },
  { id: "estudio-creativo", nombre: "Estudio creativo", archivo: "/plantillas/galeria/estudio-creativo.webp" },
  { id: "consultorio", nombre: "Oficina de consultoría", archivo: "/plantillas/galeria/consultorio.webp" },
  { id: "retrato-profesional", nombre: "Retrato profesional", archivo: "/plantillas/galeria/retrato-profesional.webp" },
] as const;

export const imagenBienvenida = galeriaPlantillas[3];

export function obtenerImagenGaleria(id: unknown) {
  return galeriaPlantillas.find((imagen) => imagen.id === id);
}
