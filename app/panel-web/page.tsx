
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Globe2,
  LayoutTemplate,
  Link2,
  LoaderCircle,
  Pencil,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

type PaginaWeb = {
  id: string;
  nombre: string;
  slug: string;
  tipo_enlace: "ruta" | "subdominio";
  plantilla_id: string;
  publicada: boolean;
};

export default function PanelWebPage() {
  const [pagina, setPagina] = useState<PaginaWeb | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;

    async function cargarPagina() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw new Error("No se pudo verificar tu sesión.");
        }

        const { data, error: paginaError } = await supabase
          .from("paginas_web")
          .select(
            "id, nombre, slug, tipo_enlace, plantilla_id, publicada",
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (paginaError) throw paginaError;

        if (activo) {
          setPagina(data);
        }
      } catch (err) {
        console.error("Error cargando página web:", err);

        if (activo) {
          setError("No pudimos cargar los datos de tu página.");
        }
      } finally {
        if (activo) setLoading(false);
      }
    }

    void cargarPagina();

    return () => {
      activo = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoaderCircle
          size={30}
          className="animate-spin text-green-600"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
        {error}
      </div>
    );
  }

  if (!pagina) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold">
          Todavía no tienes una página web
        </h1>

        <Link
          href="/elegir-plantilla"
          className="mt-5 inline-flex rounded-xl bg-green-600 px-5 py-3 font-bold text-white"
        >
          Elegir plantilla
        </Link>
      </div>
    );
  }

  const enlace =
    pagina.tipo_enlace === "subdominio"
      ? `https://${pagina.slug}.catalagox.com`
      : `https://catalagox.com/${pagina.slug}`;

  const nombrePlantilla =
    pagina.plantilla_id.charAt(0).toUpperCase() +
    pagina.plantilla_id.slice(1);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-bold text-green-600">
            Panel de páginas web
          </p>

          <h1 className="text-3xl font-black tracking-tight text-gray-900">
            Mi página web
          </h1>

          <p className="mt-2 text-gray-500">
            Administra y personaliza tu presencia en Internet.
          </p>
        </div>

        <Link
          href="/panel-web/editor"
          className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-bold text-white transition hover:bg-green-700"
        >
          <Pencil size={18} />
          Editar mi página
          <ArrowRight size={17} />
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-600">
            <Globe2 size={24} />
          </div>

          <p className="text-sm text-gray-500">
            Nombre de la página
          </p>

          <h2 className="mt-2 truncate text-xl font-black">
            {pagina.nombre}
          </h2>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <LayoutTemplate size={24} />
          </div>

          <p className="text-sm text-gray-500">
            Plantilla seleccionada
          </p>

          <h2 className="mt-2 text-xl font-black">
            {nombrePlantilla}
          </h2>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
            <Link2 size={24} />
          </div>

          <p className="text-sm text-gray-500">
            Estado de publicación
          </p>

          <span
            className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-sm font-bold ${
              pagina.publicada
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {pagina.publicada ? "Publicada" : "Borrador"}
          </span>
        </div>
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-green-100 p-3 text-green-600">
            <Link2 size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-black">
              Enlace de tu página
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {pagina.tipo_enlace === "subdominio"
                ? "Elegiste utilizar un subdominio de Catalagox."
                : "Elegiste utilizar un enlace de Catalagox."}
            </p>

            <div className="mt-5 break-all rounded-xl bg-gray-50 p-4 text-sm font-semibold text-green-700">
              {enlace}
            </div>

            {pagina.publicada ? (
              <a
                href={enlace}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-green-700 hover:underline"
              >
                Visitar página
                <ExternalLink size={16} />
              </a>
            ) : (
              <p className="mt-4 text-sm text-amber-700">
                Tu página todavía no está publicada. Este enlace
                se activará cuando implementemos la publicación.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="flex flex-col items-start justify-between gap-5 rounded-2xl bg-gray-900 p-7 text-white md:flex-row md:items-center">
        <div>
          <h2 className="text-xl font-black">
            Personaliza tu página web
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-300">
            Modifica los textos, botones, enlaces, colores y
            secciones de tu página desde nuestro editor.
          </p>
        </div>

        <Link
          href="/panel-web/editor"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-gray-900 transition hover:bg-gray-100"
        >
          Abrir editor
          <ArrowRight size={18} />
        </Link>
      </section>
    </div>
  );
}
