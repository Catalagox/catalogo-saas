"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Upload,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";
import imageCompression from "browser-image-compression";
import { supabase } from "@/lib/supabaseClient";

type Categoria = {
  id: string;
  nombre: string;
};

type Props = {
  userId: string | null;
  catalogoId: string;
  categorias: Categoria[];
  onCreated: () => void;
};

const campoClassName =
  "min-h-11 w-full rounded-xl border border-[var(--border-card)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName =
  "mb-2 block text-sm font-semibold text-[var(--text-primary)]";

export default function CreateProductForm({
  userId,
  catalogoId,
  categorias,
  onCreated,
}: Props) {
  const id = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const enviandoRef = useRef(false);

  const [loading, setLoading] = useState(false);
  const [imagen, setImagen] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [producto, setProducto] = useState({
    nombre: "",
    descripcion: "",
    precio: "",
    categoria_id: "",
  });

  useEffect(() => {
    if (!imagen) {
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(imagen);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [imagen]);

  const handleChange = (
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = event.target;

    setProducto((actual) => ({
      ...actual,
      [name]: value,
    }));

    setError("");
    setMensaje("");
  };

  const handleImagenChange = (event: ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    if (!archivo) return;

    setError("");
    setMensaje("");

    if (!archivo.type.startsWith("image/")) {
      setError("Selecciona un archivo de imagen.");
      event.target.value = "";
      return;
    }

    setImagen(archivo);
  };

  const eliminarImagen = () => {
    setImagen(null);
    setError("");
    setMensaje("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const resetForm = () => {
    setProducto({
      nombre: "",
      descripcion: "",
      precio: "",
      categoria_id: "",
    });

    setImagen(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const subirImagen = async (
    archivo: File,
    catalogoId: string,
    accessToken: string,
  ) => {
    const convertirConCanvas = async (
      original: File,
      formato: "image/webp" | "image/jpeg",
    ): Promise<File> => {
      const url = URL.createObjectURL(original);

      try {
        return await new Promise<File>((resolve, reject) => {
          const img = new Image();

          img.onload = () => {
            try {
              const maxDimension = 1200;
              const escala = Math.min(
                1,
                maxDimension / Math.max(img.naturalWidth, img.naturalHeight),
              );

              const canvas = document.createElement("canvas");
              canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
              canvas.height = Math.max(
                1,
                Math.round(img.naturalHeight * escala),
              );

              const contexto = canvas.getContext("2d");

              if (!contexto) {
                reject(new Error("No se pudo preparar la imagen."));
                return;
              }

              contexto.drawImage(img, 0, 0, canvas.width, canvas.height);

              canvas.toBlob(
                (blob) => {
                  if (!blob) {
                    reject(
                      new Error("El navegador no pudo procesar la imagen."),
                    );
                    return;
                  }

                  // Algunos navegadores pueden devolver PNG aunque
                  // se solicite WebP. Conservamos el formato real.
                  if (formato === "image/webp" && blob.type !== "image/webp") {
                    reject(new Error("El navegador no pudo generar WebP."));
                    return;
                  }

                  if (formato === "image/jpeg" && blob.type !== "image/jpeg") {
                    reject(new Error("El navegador no pudo generar JPEG."));
                    return;
                  }

                  const extension = blob.type === "image/webp" ? "webp" : "jpg";

                  resolve(
                    new File(
                      [blob],
                      `${original.name.replace(/\.[^.]+$/, "")}.${extension}`,
                      {
                        type: blob.type,
                        lastModified: Date.now(),
                      },
                    ),
                  );
                },
                formato,
                0.82,
              );
            } catch (error) {
              reject(error);
            }
          };

          img.onerror = () => {
            reject(new Error("El navegador no pudo leer esta imagen."));
          };

          img.src = url;
        });
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    let comprimida: File | null = null;

    // Primer intento: compresión con browser-image-compression.
    try {
      const resultado = await imageCompression(archivo, {
        maxSizeMB: 0.8,
        maxWidthOrHeight: 1200,
        useWebWorker: false,
        fileType: "image/webp",
      });

      if (resultado.type === "image/webp") {
        comprimida = resultado;
      }
    } catch (error) {
      console.warn("No se pudo convertir la imagen a WebP:", error);
    }

    // Segundo intento: Canvas en WebP y después JPEG.
    if (!comprimida) {
      try {
        comprimida = await convertirConCanvas(archivo, "image/webp");
      } catch (error) {
        console.warn("Conversión a WebP no disponible:", error);
      }
    }

    if (!comprimida) {
      try {
        comprimida = await convertirConCanvas(archivo, "image/jpeg");
      } catch (error) {
        console.error("Fallaron las conversiones de imagen:", {
          error,
          nombre: archivo.name,
          tipo: archivo.type,
          tamanoBytes: archivo.size,
          navegador: navigator.userAgent,
        });

        throw new Error(
          "No pudimos procesar esta imagen. Prueba con una foto JPG o PNG.",
        );
      }
    }

    

    const formData = new FormData();
    formData.append("file", comprimida);
    formData.append("catalogoId", catalogoId);

    const response = await fetch("/api/upload-product-image", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "No pudimos subir la imagen.");
    }

    return {
      publicUrl: data.url as string,
      filePath: data.filePath as string,
    };
  };

  const crearProducto = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (enviandoRef.current) return;

    setError("");
    setMensaje("");

    if (!userId || !catalogoId) {
      setError("No pudimos identificar tu tienda. Recarga la página.");
      return;
    }

    const nombre = producto.nombre.trim();
    const precio = Number(producto.precio);

    if (!nombre) {
      setError("Escribe el nombre del producto.");
      return;
    }

    if (!producto.precio.trim() || !Number.isFinite(precio) || precio < 0) {
      setError("Ingresa un precio válido, igual o mayor que cero.");
      return;
    }

    if (!imagen) {
      setError("Selecciona una imagen para el producto.");
      return;
    }

    enviandoRef.current = true;
    setLoading(true);

    let rutaSubida: string | null = null;

    
try {
  // Obtener y validar la sesión actual.
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session || session.user.id !== userId) {
    throw new Error(
      "Tu sesión no es válida. Inicia sesión nuevamente."
    );
  }

  // Comprobar que el catálogo pertenece al usuario.
  const { data: catalogo, error: catalogoError } = await supabase
    .from("catalogos")
    .select("suscripcion_activa")
    .eq("id", catalogoId)
    .eq("user_id", userId)
    .eq("tipo_sitio", "tienda")
    .single();

  if (catalogoError || !catalogo) {
    console.error("Error validando suscripción:", catalogoError);
    throw new Error("No pudimos validar tu catálogo.");
  }

  if (!catalogo.suscripcion_activa) {
    throw new Error(
      "Tu suscripción está vencida. Renueva tu plan para seguir agregando productos."
    );
  }

  // Subir imagen enviando catálogo y token de sesión.
  const subida = await subirImagen(
    imagen,
    catalogoId,
    session.access_token
  );

  rutaSubida = subida.filePath;


      const { error: insertError } = await supabase.from("productos").insert({
        user_id: userId,
        catalogo_id: catalogoId,
        nombre,
        descripcion: producto.descripcion.trim(),
        precio,
        categoria_id: producto.categoria_id || null,
        imagen_url: subida.publicUrl,
        disponible: true,
      });

      if (insertError) {
        console.error("Error guardando producto:", insertError);
        throw new Error(
          "No pudimos guardar el producto. Inténtalo nuevamente.",
        );
      }
    } catch (err) {
      if (rutaSubida) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from("productos")
            .remove([rutaSubida]);

          if (cleanupError) {
            console.error(
              "Error eliminando imagen sin producto:",
              cleanupError,
            );
          }
        } catch (cleanupError) {
          console.error("Error limpiando imagen:", cleanupError);
        }
      }

      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al crear el producto.",
      );
      return;
    } finally {
      enviandoRef.current = false;
      setLoading(false);
    }

    resetForm();
    setMensaje(`Producto “${nombre}” creado correctamente.`);
    onCreated();
  };

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="mx-auto mb-12 w-full max-w-4xl rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] shadow-sm md:p-8"
    >
      {(loading || error || mensaje) && (
        <div
          className="fixed inset-x-0 top-4 z-[99999] flex justify-center px-4 sm:top-6"
          aria-live="polite"
          aria-atomic="true"
        >
          <div
            className={`flex w-full max-w-md items-center gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-xl ${
              error
                ? "border-red-300/30 bg-red-950 text-white"
                : mensaje
                  ? "border-green-300/30 bg-green-700 text-white"
                  : "border-white/10 bg-gray-950 text-white"
            }`}
            role={error ? "alert" : "status"}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
              {loading ? (
                <LoaderCircle className="h-6 w-6 animate-spin" />
              ) : error ? (
                <AlertCircle className="h-6 w-6" />
              ) : (
                <CheckCircle2 className="h-6 w-6" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">
                {loading
                  ? "Procesando tu producto"
                  : error
                    ? "No se pudo completar"
                    : "¡Producto publicado!"}
              </p>

              <p className="mt-1 break-words text-sm leading-relaxed text-white/85">
                {loading
                  ? "Estamos optimizando la imagen y guardando tu producto. No cierres esta página."
                  : error
                    ? error
                    : mensaje}
              </p>
            </div>

            {!loading && (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMensaje("");
                }}
                aria-label="Cerrar notificación"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-secondary)]">
          <Plus size={22} aria-hidden="true" />
        </div>

        <h2 id={`${id}-titulo`} className="text-xl font-bold sm:text-2xl">
          Nuevo producto
        </h2>
      </div>

      <form onSubmit={crearProducto} aria-busy={loading}>
        <fieldset disabled={loading} className="m-0 min-w-0 border-0 p-0">
          <legend className="sr-only">Datos del producto</legend>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 lg:gap-8">
            <div className="min-w-0 lg:col-span-2">
              <p className={labelClassName}>Imagen de portada</p>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={
                    preview
                      ? "Cambiar imagen del producto"
                      : "Seleccionar imagen del producto"
                  }
                  className="group flex aspect-square w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[var(--border-card)] bg-[var(--bg-secondary)] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview}
                      alt="Vista previa del producto"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="block p-6 text-center">
                      <Upload
                        className="mx-auto mb-4 h-8 w-8 text-[var(--text-secondary)]"
                        aria-hidden="true"
                      />

                      <span className="block text-sm font-semibold">
                        Seleccionar imagen
                      </span>

                      <span className="mt-2 block text-xs leading-relaxed text-[var(--text-secondary)]">
                        La imagen se optimiza antes de subirla.
                      </span>
                    </span>
                  )}
                </button>

                {preview && (
                  <button
                    type="button"
                    onClick={eliminarImagen}
                    aria-label="Eliminar imagen seleccionada"
                    className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-card)] bg-[var(--bg-card)] text-[var(--color-danger)] shadow-sm transition-colors hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-danger)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label="Imagen del producto"
                className="hidden"
                onChange={handleImagenChange}
              />

              {imagen && (
                <p className="mt-2 break-all text-xs text-[var(--text-secondary)]">
                  {imagen.name}
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-5 lg:col-span-3">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-nombre`} className={labelClassName}>
                    Nombre
                  </label>

                  <input
                    id={`${id}-nombre`}
                    name="nombre"
                    type="text"
                    required
                    value={producto.nombre}
                    onChange={handleChange}
                    placeholder="Ej.: Camiseta de algodón"
                    className={campoClassName}
                  />
                </div>

                <div>
                  <label htmlFor={`${id}-precio`} className={labelClassName}>
                    Precio
                  </label>

                  <input
                    id={`${id}-precio`}
                    name="precio"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    required
                    value={producto.precio}
                    onChange={handleChange}
                    placeholder="0.00"
                    className={campoClassName}
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`${id}-categoria`} className={labelClassName}>
                  Categoría
                </label>

                <select
                  id={`${id}-categoria`}
                  name="categoria_id"
                  value={producto.categoria_id}
                  onChange={handleChange}
                  className={campoClassName}
                >
                  <option value="">Sin categoría</option>

                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={`${id}-descripcion`} className={labelClassName}>
                  Descripción
                  <span className="ml-1 font-normal text-[var(--text-secondary)]">
                    (opcional)
                  </span>
                </label>

                <textarea
                  id={`${id}-descripcion`}
                  name="descripcion"
                  rows={4}
                  value={producto.descripcion}
                  onChange={handleChange}
                  placeholder="Describe los detalles de tu producto..."
                  className={`${campoClassName} resize-y`}
                />
              </div>

              <button
                type="submit"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-3 text-sm font-bold text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={18} aria-hidden="true" />
                {loading ? "Procesando..." : "Publicar producto"}
              </button>
            </div>
          </div>
        </fieldset>
      </form>
    </section>
  );
}

/*"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Upload, X, Plus } from "lucide-react";
import imageCompression from "browser-image-compression";
import { supabase } from "@/lib/supabaseClient";

type Categoria = {
  id: string;
  nombre: string;
};

type Props = {
  userId: string | null;
  catalogoId: string;
  categorias: Categoria[];
  onCreated: () => void;
};

const campoClassName =
  "min-h-11 w-full rounded-xl border border-[var(--border-card)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName =
  "mb-2 block text-sm font-semibold text-[var(--text-primary)]";

export default function CreateProductForm({
  userId,
  catalogoId,
  categorias,
  onCreated,
}: Props) {
  const id = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const enviandoRef = useRef(false);

  const [loading, setLoading] = useState(false);
  const [imagen, setImagen] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [producto, setProducto] = useState({
    nombre: "",
    descripcion: "",
    precio: "",
    categoria_id: "",
  });

  useEffect(() => {
    if (!imagen) {
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(imagen);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [imagen]);

  const handleChange = (
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = event.target;

    setProducto((actual) => ({
      ...actual,
      [name]: value,
    }));

    setError("");
    setMensaje("");
  };

  const handleImagenChange = (event: ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    if (!archivo) return;

    setError("");
    setMensaje("");

    if (!archivo.type.startsWith("image/")) {
      setError("Selecciona un archivo de imagen.");
      event.target.value = "";
      return;
    }

    setImagen(archivo);
  };

  const eliminarImagen = () => {
    setImagen(null);
    setError("");
    setMensaje("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const resetForm = () => {
    setProducto({
      nombre: "",
      descripcion: "",
      precio: "",
      categoria_id: "",
    });

    setImagen(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const subirImagen = async (archivo: File, propietarioId: string) => {
    const opciones = {
      maxSizeMB: 0.8,
      maxWidthOrHeight: 1200,
      useWebWorker: true,
      fileType: "image/webp",
      alwaysKeepResolution: false,
    };

    let comprimida: File;

    try {
      comprimida = await imageCompression(archivo, opciones);
    } catch {
      try {
        comprimida = await imageCompression(archivo, {
          ...opciones,
          useWebWorker: false,
        });
      } catch {
        throw new Error(
          "No pudimos procesar la imagen. Intenta con una imagen JPG, PNG o WebP.",
        );
      }
    }

    if (comprimida.type !== "image/webp") {
      throw new Error(
        "No pudimos convertir la imagen a WebP. Intenta con otra imagen.",
      );
    }

    const filePath = `${propietarioId}/${crypto.randomUUID()}.webp`;

    const { error: uploadError } = await supabase.storage
      .from("productos")
      .upload(filePath, comprimida, {
        cacheControl: "31536000",
        upsert: false,
        contentType: "image/webp",
      });

    if (uploadError) {
      console.error("Error subiendo imagen:", uploadError);
      throw new Error("No pudimos subir la imagen. Inténtalo nuevamente.");
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("productos").getPublicUrl(filePath);

    return { publicUrl, filePath };
  };

  const crearProducto = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (enviandoRef.current) return;

    setError("");
    setMensaje("");

    if (!userId || !catalogoId) {
      setError("No pudimos identificar tu tienda. Recarga la página.");
      return;
    }

    const nombre = producto.nombre.trim();
    const precio = Number(producto.precio);

    if (!nombre) {
      setError("Escribe el nombre del producto.");
      return;
    }

    if (
      !producto.precio.trim() ||
      !Number.isFinite(precio) ||
      precio < 0
    ) {
      setError("Ingresa un precio válido, igual o mayor que cero.");
      return;
    }

    if (!imagen) {
      setError("Selecciona una imagen para el producto.");
      return;
    }

    enviandoRef.current = true;
    setLoading(true);

    let rutaSubida: string | null = null;

    try {
      const { data: catalogo, error: catalogoError } = await supabase
        .from("catalogos")
        .select("suscripcion_activa")
        .eq("id", catalogoId)
        .eq("user_id", userId)
        .eq("tipo_sitio", "tienda")
        .single();

      if (catalogoError) {
        console.error("Error validando suscripción:", catalogoError);
        throw new Error("No pudimos validar la suscripción.");
      }

      if (!catalogo.suscripcion_activa) {
        throw new Error(
          "Tu suscripción está vencida. Renueva tu plan para seguir agregando productos.",
        );
      }

      const subida = await subirImagen(imagen, userId);
      rutaSubida = subida.filePath;

      const { error: insertError } = await supabase
        .from("productos")
        .insert({
          user_id: userId,
          catalogo_id: catalogoId,
          nombre,
          descripcion: producto.descripcion.trim(),
          precio,
          categoria_id: producto.categoria_id || null,
          imagen_url: subida.publicUrl,
          disponible: true,
        });

      if (insertError) {
        console.error("Error guardando producto:", insertError);
        throw new Error("No pudimos guardar el producto. Inténtalo nuevamente.");
      }
    } catch (err) {
      if (rutaSubida) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from("productos")
            .remove([rutaSubida]);

          if (cleanupError) {
            console.error("Error eliminando imagen sin producto:", cleanupError);
          }
        } catch (cleanupError) {
          console.error("Error limpiando imagen:", cleanupError);
        }
      }

      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al crear el producto.",
      );
      return;
    } finally {
      enviandoRef.current = false;
      setLoading(false);
    }

    resetForm();
    setMensaje(`Producto “${nombre}” creado correctamente.`);
    onCreated();
  };

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="mx-auto mb-12 w-full max-w-4xl rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] shadow-sm md:p-8"
    >
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-secondary)]">
          <Plus size={22} aria-hidden="true" />
        </div>

        <h2
          id={`${id}-titulo`}
          className="text-xl font-bold sm:text-2xl"
        >
          Nuevo producto
        </h2>
      </div>

      <form onSubmit={crearProducto} aria-busy={loading}>
        <fieldset
          disabled={loading}
          className="m-0 min-w-0 border-0 p-0"
        >
          <legend className="sr-only">Datos del producto</legend>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 lg:gap-8">
            <div className="min-w-0 lg:col-span-2">
              <p className={labelClassName}>Imagen de portada</p>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={
                    preview
                      ? "Cambiar imagen del producto"
                      : "Seleccionar imagen del producto"
                  }
                  className="group flex aspect-square w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[var(--border-card)] bg-[var(--bg-secondary)] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview}
                      alt="Vista previa del producto"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="block p-6 text-center">
                      <Upload
                        className="mx-auto mb-4 h-8 w-8 text-[var(--text-secondary)]"
                        aria-hidden="true"
                      />

                      <span className="block text-sm font-semibold">
                        Seleccionar imagen
                      </span>

                      <span className="mt-2 block text-xs leading-relaxed text-[var(--text-secondary)]">
                        La imagen se optimiza antes de subirla.
                      </span>
                    </span>
                  )}
                </button>

                {preview && (
                  <button
                    type="button"
                    onClick={eliminarImagen}
                    aria-label="Eliminar imagen seleccionada"
                    className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-card)] bg-[var(--bg-card)] text-[var(--color-danger)] shadow-sm transition-colors hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-danger)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label="Imagen del producto"
                className="hidden"
                onChange={handleImagenChange}
              />

              {imagen && (
                <p className="mt-2 break-all text-xs text-[var(--text-secondary)]">
                  {imagen.name}
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-5 lg:col-span-3">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-nombre`} className={labelClassName}>
                    Nombre
                  </label>

                  <input
                    id={`${id}-nombre`}
                    name="nombre"
                    type="text"
                    required
                    value={producto.nombre}
                    onChange={handleChange}
                    placeholder="Ej.: Camiseta de algodón"
                    className={campoClassName}
                  />
                </div>

                <div>
                  <label htmlFor={`${id}-precio`} className={labelClassName}>
                    Precio
                  </label>

                  <input
                    id={`${id}-precio`}
                    name="precio"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    required
                    value={producto.precio}
                    onChange={handleChange}
                    placeholder="0.00"
                    className={campoClassName}
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`${id}-categoria`} className={labelClassName}>
                  Categoría
                </label>

                <select
                  id={`${id}-categoria`}
                  name="categoria_id"
                  value={producto.categoria_id}
                  onChange={handleChange}
                  className={campoClassName}
                >
                  <option value="">Sin categoría</option>

                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${id}-descripcion`}
                  className={labelClassName}
                >
                  Descripción
                  <span className="ml-1 font-normal text-[var(--text-secondary)]">
                    (opcional)
                  </span>
                </label>

                <textarea
                  id={`${id}-descripcion`}
                  name="descripcion"
                  rows={4}
                  value={producto.descripcion}
                  onChange={handleChange}
                  placeholder="Describe los detalles de tu producto..."
                  className={`${campoClassName} resize-y`}
                />
              </div>

              <button
                type="submit"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-3 text-sm font-bold text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={18} aria-hidden="true" />
                {loading ? "Procesando..." : "Publicar producto"}
              </button>
            </div>
          </div>
        </fieldset>

        {error && (
          <p
            role="alert"
            className="mt-5 text-sm leading-relaxed text-[var(--color-danger)]"
          >
            {error}
          </p>
        )}

        {mensaje && (
          <p
            role="status"
            className="mt-5 text-sm leading-relaxed text-[var(--text-primary)]"
          >
            {mensaje}
          </p>
        )}
      </form>
    </section>
  );
}
  */
