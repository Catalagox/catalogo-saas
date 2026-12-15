
"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Globe2,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Pencil,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

interface PanelWebLayoutProps {
  children: ReactNode;
}

type PaginaWeb = {
  id: string;
  nombre: string;
  slug: string;
  plantilla_id: string;
  publicada: boolean;
};

export default function PanelWebLayout({
  children,
}: PanelWebLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pagina, setPagina] = useState<PaginaWeb | null>(null);
  const [menuAbierto, setMenuAbierto] = useState(false);

  const esEditor =
    pathname === "/panel-web/editor" ||
    pathname.startsWith("/panel-web/editor/");

  useEffect(() => {
    let activo = true;

    async function verificarAcceso() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!activo) return;

        if (authError || !user) {
          router.replace(
            `/auth?redirect=${encodeURIComponent(pathname)}`,
          );
          return;
        }

        const { data, error: paginaError } = await supabase
          .from("paginas_web")
          .select("id, nombre, slug, plantilla_id, publicada")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!activo) return;

        if (paginaError) throw paginaError;

        if (!data) {
          router.replace("/elegir-plantilla");
          return;
        }

        setPagina(data);
        setLoading(false);
      } catch (err) {
        console.error("Error verificando panel web:", err);

        if (activo) {
          setError(
            "No pudimos cargar tu página web. Inténtalo nuevamente.",
          );
          setLoading(false);
        }
      }
    }

    void verificarAcceso();

    return () => {
      activo = false;
    };
  }, [router, pathname]);

  useEffect(() => {
    setMenuAbierto(false);
  }, [pathname]);

  async function cerrarSesion() {
    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      setError("No pudimos cerrar la sesión.");
      return;
    }

    router.replace("/auth");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle
            className="animate-spin text-green-600"
            size={32}
          />
          <p className="text-sm font-medium text-gray-500">
            Cargando tu página web...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-gray-900">
            No pudimos cargar tu página
          </h1>

          <p className="mt-3 text-sm text-gray-500">{error}</p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700"
          >
            Intentar nuevamente
          </button>
        </div>
      </div>
    );
  }

  if (!pagina) return null;

  const enlaces = [
    {
      href: "/panel-web",
      nombre: "Mi página web",
      icono: LayoutDashboard,
    },
    {
      href: "/panel-web/editor",
      nombre: "Editor de página",
      icono: Pencil,
    },
  ];

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-gray-900">
      {esEditor ? (
        <main className="min-h-dvh">{children}</main>
      ) : (
        <div className="flex min-h-dvh">
          {menuAbierto && (
            <button
              type="button"
              aria-label="Cerrar menú"
              onClick={() => setMenuAbierto(false)}
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            />
          )}

          <aside
            className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${
              menuAbierto
                ? "translate-x-0"
                : "-translate-x-full"
            }`}
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-6">
              <Link
                href="/panel-web"
                className="text-xl font-black tracking-tight text-green-600"
              >
                Linkes.bio
              </Link>

              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setMenuAbierto(false)}
                className="lg:hidden"
              >
                <X size={22} />
              </button>
            </div>

            <div className="border-b border-gray-100 px-5 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-600">
                  <Globe2 size={23} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">
                    {pagina.nombre}
                  </p>

                  <p className="truncate text-xs text-gray-500">
                    {pagina.slug}
                  </p>
                </div>
              </div>

              <span className="mt-3 inline-block rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                {pagina.publicada ? "Publicada" : "Borrador"}
              </span>
            </div>

            <nav className="flex-1 space-y-2 p-4">
              {enlaces.map((enlace) => {
                const Icono = enlace.icono;

                const activo =
                  pathname === enlace.href;

                return (
                  <Link
                    key={enlace.href}
                    href={enlace.href}
                    onClick={() => setMenuAbierto(false)}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      activo
                        ? "bg-green-50 text-green-700"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    <Icono size={19} />
                    {enlace.nombre}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-2 border-t border-gray-100 p-4">
              <Link
                href="/"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-100"
              >
                <ArrowLeft size={19} />
                Ir a Linkes.bio
              </Link>

              <button
                type="button"
                onClick={() => void cerrarSesion()}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                <LogOut size={19} />
                Cerrar sesión
              </button>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4 lg:hidden">
              <span className="font-black text-green-600">
                Linkes.bio
              </span>

              <button
                type="button"
                aria-label="Abrir menú"
                onClick={() => setMenuAbierto(true)}
                className="rounded-xl border border-gray-200 p-2"
              >
                <Menu size={22} />
              </button>
            </header>

            <main className="w-full flex-1 p-5 md:p-8">
              {children}
            </main>
          </div>
        </div>
      )}
    </div>
  );
}
