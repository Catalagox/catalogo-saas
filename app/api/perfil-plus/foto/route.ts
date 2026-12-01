import sharp from "sharp";
import { NextResponse } from "next/server";
import { adminPerfil, sitioPaginaDeSesion } from "@/lib/perfil-plus/servidor";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const cuenta = await sitioPaginaDeSesion();
    if (!cuenta) return NextResponse.json({ error: "Inicia sesión con una cuenta que tenga una página web." }, { status: 403 });
    if (Number(req.headers.get("content-length")) > 2150000) {
      return NextResponse.json({ error: "La foto debe pesar como máximo 2 MB." }, { status: 413 });
    }
    const formulario = await req.formData();
    const foto = formulario.get("foto");
    const portada = formulario.get("uso") === "portada";
    if (!(foto instanceof File) || foto.size > 2097152 || foto.size < 20) {
      return NextResponse.json({ error: "Selecciona una foto de hasta 2 MB." }, { status: 400 });
    }
    let bytes: Buffer;
    try {
      const imagen = sharp(Buffer.from(await foto.arrayBuffer()), { limitInputPixels: 16000000 });
      const formato = (await imagen.metadata()).format;
      if (formato !== "jpeg" && formato !== "png" && formato !== "webp") throw new Error("Formato inválido");
      bytes = await imagen.rotate().resize(portada ? 720 : 480, portada ? 720 : 480, { fit: "cover", position: "centre" }).webp({ quality: 85 }).toBuffer();
    } catch {
      return NextResponse.json({ error: "Selecciona una imagen JPG, PNG o WebP válida." }, { status: 400 });
    }

    const bucket = adminPerfil().storage.from("perfil-plus-fotos");
    const carpeta = cuenta.sitio.id;
    const { data: fotos, error: errorLista } = await bucket.list(carpeta, { limit: 20 });
    if (errorLista) throw errorLista;
    if (fotos.length >= 20) return NextResponse.json({ error: "Alcanzaste el límite de fotos guardadas. Contacta con soporte para liberar espacio." }, { status: 409 });

    const ruta = `${carpeta}/${crypto.randomUUID()}.webp`;
    const { error } = await bucket.upload(ruta, bytes, { contentType: "image/webp", cacheControl: "31536000" });
    if (error) throw error;
    return NextResponse.json({ ruta });
  } catch (error) {
    console.error("Carga de foto Perfil Plus", error);
    return NextResponse.json({ error: "No pudimos subir la foto." }, { status: 500 });
  }
}
