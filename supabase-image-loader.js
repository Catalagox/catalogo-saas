const rutaTransformada = "/storage/v1/render/image/public/";
const rutaOriginal = "/storage/v1/object/public/";
const parametrosTransformacion = ["width", "height", "quality", "resize", "format"];

/** @param {string} src */
export function obtenerUrlPublicaOriginal(src) {
  if (!/^https?:\/\//i.test(src)) return src;

  let url;
  try {
    url = new URL(src);
  } catch {
    return src;
  }

  if (!url.hostname.endsWith(".supabase.co") || !url.pathname.startsWith(rutaTransformada)) {
    return src;
  }

  url.pathname = rutaOriginal + url.pathname.slice(rutaTransformada.length);
  for (const parametro of parametrosTransformacion) {
    url.searchParams.delete(parametro);
  }
  return url.toString();
}

/** @param {{ src: string }} props */
export default function supabaseLoader({ src }) {
  return obtenerUrlPublicaOriginal(src);
}
