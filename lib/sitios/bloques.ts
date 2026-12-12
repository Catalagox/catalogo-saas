export const fondosPlus = { aurora: "Aurora", ocaso: "Atardecer", estrellas: "Estrellas", burbujas: "Burbujas", navidad: "Navidad · Nieve y luces" } as const;
export type FondoAnimado = keyof typeof fondosPlus;
export function validarFondo(valor: unknown): FondoAnimado | undefined {
  return typeof valor === "string" && Object.prototype.hasOwnProperty.call(fondosPlus, valor)
    ? valor as FondoAnimado : undefined;
}

export const tiposBloque = {
  titulo: { etiqueta: "Título", maximo: 120 },
  texto: { etiqueta: "Descripción", maximo: 1000 },
  enlace: { etiqueta: "Botón con enlace", maximo: 60 },
} as const;

export type TipoBloque = keyof typeof tiposBloque;
export type BloqueSitio = {
  id: string;
  tipo: TipoBloque;
  texto: string;
  url?: string;
  estilo?: "perfil-enlaces" | "bienvenida-servicios";
  rol?: "marca" | "servicio" | "titulo-servicios" | "titulo-redes" | "red-social";
  descripcionServicio?: string;
  tipografiaBienvenida?: DisenoTituloBienvenida;
  icono?: string;
  disenoPerfil?: DisenoPerfil;
  disenoEnlace?: DisenoEnlace;
};

export function enlaceHttps(valor: string | undefined) {
  if (!valor || !URL.canParse(valor)) return null;
  const url = new URL(valor);
  return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
}

export function cargarBloques(fila: {
  bloques?: unknown;
  titulo: string;
  texto_boton: string;
  url_boton: string;
}): BloqueSitio[] {
  if (Array.isArray(fila.bloques)) {
    return fila.bloques.filter((bloque): bloque is BloqueSitio =>
      bloque !== null && typeof bloque === "object" &&
      typeof bloque.id === "string" && typeof bloque.texto === "string" &&
      (bloque.tipo === "titulo" || bloque.tipo === "texto" || bloque.tipo === "enlace") &&
      (bloque.url === undefined || typeof bloque.url === "string"),
    );
  }

  const bloques: BloqueSitio[] = [{ id: "titulo-inicial", tipo: "titulo", texto: fila.titulo }];
  if (fila.texto_boton && fila.url_boton) {
    bloques.push({ id: "enlace-inicial", tipo: "enlace", texto: fila.texto_boton, url: fila.url_boton });
  }
  return bloques;
}

export const accesosPerfil = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  web: "Mi sitio web",
  mapa: "Cómo llegar",
} as const;

export function esPerfilEnlaces(bloques: BloqueSitio[]) {
  return bloques.some((bloque) => bloque.estilo === "perfil-enlaces");
}

export function esBienvenidaServicios(bloques: BloqueSitio[]) {
  return bloques.some((bloque) => bloque.estilo === "bienvenida-servicios");
}

export type DisenoTarjetasBienvenida = {
  fondo?: string;
  texto?: string;
  icono?: string;
  tamano?: "compacto" | "normal" | "amplio";
  espacio?: "corto" | "normal" | "amplio";
  estilo?: "borde" | "elevada" | "plana";
};

export type DisenoTituloBienvenida = {
  color?: string;
  fuente?: "serif" | "verdana";
  tamano?: number;
  tamanoMovil?: number;
  peso?: 500 | 700 | 900;
  mayusculas?: boolean;
  espaciado?: "cerrado" | "normal" | "amplio";
  alineacion?: "izquierda" | "centro" | "derecha";
};

export type DisenoPerfil = {
  tituloBienvenida?: DisenoTituloBienvenida;
  fuenteBienvenida?: "serif" | "verdana";
  redesPrimeroBienvenida?: boolean;
  foto?: string;
  titulosBienvenidaEditables?: boolean;
  tarjetasBienvenida?: DisenoTarjetasBienvenida;
  imagenGaleria?: string;
  temaBienvenida?: "azul" | "terracota";
  fotoPlus?: string;
  animacion?: FondoAnimado;
  coloresFondos?: Partial<Record<FondoAnimado | "simple", string>>;
  ocultarCredito?: boolean;
  fondo?: string;
  fondoMain?: string;
  texto?: string;
};

export type DisenoEnlace = {
  forma?: "cuadrado" | "suave" | "redondo";
  acabado?: "cristal" | "solido" | "contorno" | "degradado";
  color?: string;
  colorTexto?: string;
  formaIcono?: "cuadrado" | "suave" | "redondo";
  fondoIcono?: string;
  colorIcono?: string;
};

export type SeleccionPerfil =
  | { tipo: "foto" | "fondo" | "main" }
  | { tipo: "bloque"; id: string; galeria?: boolean };

export function colorPerfil(valor: unknown) {
  return typeof valor === "string" && /^#[0-9a-f]{6}$/i.test(valor) ? valor : undefined;
}

export function leerFuenteBienvenida(fuente: unknown): DisenoTituloBienvenida["fuente"] {
  return fuente === "serif" || fuente === "verdana" ? fuente : undefined;
}

export function leerTipografiaBienvenida(titulo: DisenoTituloBienvenida | undefined) {
  const tamanoValido = (valor: unknown, minimo: number, maximo: number) =>
    typeof valor === "number" && Number.isInteger(valor) && valor >= minimo && valor <= maximo ? valor : undefined;
  return titulo ? {
      color: colorPerfil(titulo.color),
      fuente: leerFuenteBienvenida(titulo.fuente),
      tamano: tamanoValido(titulo.tamano, 12, 88),
      tamanoMovil: tamanoValido(titulo.tamanoMovil, 12, 46),
      peso: titulo.peso === 500 || titulo.peso === 700 || titulo.peso === 900 ? titulo.peso : undefined,
      mayusculas: typeof titulo.mayusculas === "boolean" ? titulo.mayusculas : undefined,
      espaciado: titulo.espaciado === "normal" || titulo.espaciado === "amplio" ? titulo.espaciado : undefined,
      alineacion: titulo.alineacion === "izquierda" || titulo.alineacion === "derecha" || titulo.alineacion === "centro" ? titulo.alineacion : undefined,
    } : undefined;
}

export const coloresIniciales: Record<FondoAnimado, string> = {
  aurora: "#073535", ocaso: "#65183d", estrellas: "#0b1640",
  burbujas: "#08578a", navidad: "#ba2929",
};

function leerColores(valor: DisenoPerfil["coloresFondos"]) {
  const colores: NonNullable<DisenoPerfil["coloresFondos"]> = {};
  for (const clave of ["simple", ...Object.keys(fondosPlus)] as (FondoAnimado | "simple")[]) {
    const color = colorPerfil(valor?.[clave]);
    if (color) colores[clave] = color;
  }
  return Object.keys(colores).length ? colores : undefined;
}

export function leerDisenoPerfil(bloques: BloqueSitio[]): DisenoPerfil {
  const diseno = bloques.find((bloque) => bloque.estilo && bloque.disenoPerfil)?.disenoPerfil;
  const tarjetas = diseno?.tarjetasBienvenida;
  const titulo = diseno?.tituloBienvenida;
  return {
    fuenteBienvenida: leerFuenteBienvenida(diseno?.fuenteBienvenida),
    redesPrimeroBienvenida: diseno?.redesPrimeroBienvenida === true ? true : undefined,
    tituloBienvenida: leerTipografiaBienvenida(titulo),
    titulosBienvenidaEditables: diseno?.titulosBienvenidaEditables === true ? true : undefined,
    tarjetasBienvenida: tarjetas ? {
      fondo: colorPerfil(tarjetas.fondo),
      texto: colorPerfil(tarjetas.texto),
      icono: colorPerfil(tarjetas.icono),
      tamano: tarjetas.tamano === "compacto" || tarjetas.tamano === "amplio" ? tarjetas.tamano : undefined,
      espacio: tarjetas.espacio === "corto" || tarjetas.espacio === "amplio" ? tarjetas.espacio : undefined,
      estilo: tarjetas.estilo === "elevada" || tarjetas.estilo === "plana" ? tarjetas.estilo : undefined,
    } : undefined,
    temaBienvenida: diseno?.temaBienvenida === "azul" || diseno?.temaBienvenida === "terracota" ? diseno.temaBienvenida : undefined,
    imagenGaleria: typeof diseno?.imagenGaleria === "string" ? diseno.imagenGaleria : undefined,
    foto: enlaceHttps(typeof diseno?.foto === "string" ? diseno.foto : undefined) ?? undefined,
    fotoPlus: typeof diseno?.fotoPlus === "string" && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(diseno.fotoPlus) ? diseno.fotoPlus : undefined,
    coloresFondos: leerColores(diseno?.coloresFondos),
    animacion: validarFondo(diseno?.animacion),
    ocultarCredito: diseno?.ocultarCredito === true ? true : undefined,
    fondo: colorPerfil(diseno?.fondo),
    fondoMain: colorPerfil(diseno?.fondoMain),
    texto: colorPerfil(diseno?.texto),
  };
}


export function obtenerFotoPerfil(diseno: DisenoPerfil) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl && diseno.fotoPlus && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(diseno.fotoPlus)) {
    return `${supabaseUrl}/storage/v1/object/public/perfil-plus-fotos/${diseno.fotoPlus}`;
  }
  return diseno.foto;
}
