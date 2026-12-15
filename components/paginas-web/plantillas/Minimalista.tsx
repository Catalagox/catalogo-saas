
"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Facebook,
  Globe2,
  Instagram,
  Linkedin,
  Laptop,
  MessageCircle,
  Music2,
  UserRound,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

export type EnlaceMinimalista = {
  id: string;
  texto: string;
  url: string;
  icono: string;
  destacado?: boolean;
};

export type ConfiguracionMinimalista = {
  nombre: string;
  profesion: string;
  descripcion: string;
  foto: string;
  color: string;
  fondo: string;
  enlaces: EnlaceMinimalista[];
};

export const CONFIGURACION_MINIMALISTA: ConfiguracionMinimalista = {
  nombre: "María López",
  profesion: "Marketing Digital",
  descripcion:
    "Te ayudo a hacer crecer tu negocio en Internet con estrategias simples y efectivas.",
  foto: "",
  color: "#16a34a",
  fondo: "#ffffff",
  enlaces: [
    {
      id: "whatsapp",
      texto: "Contáctame por WhatsApp",
      url: "",
      icono: "whatsapp",
      destacado: true,
    },
    {
      id: "instagram",
      texto: "Sígueme en Instagram",
      url: "",
      icono: "instagram",
    },
    {
      id: "tiktok",
      texto: "Sígueme en TikTok",
      url: "",
      icono: "tiktok",
    },
    {
      id: "youtube",
      texto: "Mi canal de YouTube",
      url: "",
      icono: "youtube",
    },
    {
      id: "servicios",
      texto: "Mis servicios",
      url: "",
      icono: "servicios",
    },
    {
      id: "agenda",
      texto: "Agenda una asesoría",
      url: "",
      icono: "agenda",
    },
  ],
};

const ICONOS: Record<string, LucideIcon> = {
  whatsapp: MessageCircle,
  instagram: Instagram,
  tiktok: Music2,
  youtube: Youtube,
  servicios: Laptop,
  agenda: CalendarDays,
  facebook: Facebook,
  linkedin: Linkedin,
};

const REDES = [
  { id: "instagram", nombre: "Instagram", Icono: Instagram },
  { id: "tiktok", nombre: "TikTok", Icono: Music2 },
  { id: "youtube", nombre: "YouTube", Icono: Youtube },
  { id: "facebook", nombre: "Facebook", Icono: Facebook },
  { id: "linkedin", nombre: "LinkedIn", Icono: Linkedin },
];

interface MinimalistaProps {
  configuracion?: ConfiguracionMinimalista;
  modoEditor?: boolean;
  onSeleccionar?: (id: string) => void;
  onCambiarFoto?: (url: string) => void;
}

function urlSegura(valor: string) {
  try {
    const url = new URL(valor);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}

export default function Minimalista({
  configuracion = CONFIGURACION_MINIMALISTA,
  modoEditor = false,
  onSeleccionar,
  onCambiarFoto,
}: MinimalistaProps) {
  const {
    nombre,
    profesion,
    descripcion,
    foto,
    color,
    fondo,
    enlaces,
  } = configuracion;

  const [fotoGoogle, setFotoGoogle] = useState("");
  const [errorFoto, setErrorFoto] = useState(false);
  const [mostrarOpcionesFoto, setMostrarOpcionesFoto] =
    useState(false);

  useEffect(() => {
    if (!modoEditor) return;

    let activo = true;

    async function obtenerFotoGoogle() {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (!activo || error || !user) return;

      const metadata = user.user_metadata;

      const avatar =
        metadata?.avatar_url || metadata?.picture;

      if (
        typeof avatar === "string" &&
        urlSegura(avatar)
      ) {
        setFotoGoogle(avatar);
      }
    }

    void obtenerFotoGoogle();

    return () => {
      activo = false;
    };
  }, [modoEditor]);

  useEffect(() => {
    setErrorFoto(false);
  }, [foto]);

  function seleccionar(id: string) {
    if (modoEditor) {
      onSeleccionar?.(id);
    }
  }

  function elegirFotoGoogle() {
    if (!fotoGoogle || !onCambiarFoto) return;

    onCambiarFoto(fotoGoogle);
    setMostrarOpcionesFoto(false);
  }

  function quitarFoto() {
    if (!onCambiarFoto) return;

    onCambiarFoto("");
    setMostrarOpcionesFoto(false);
  }

  const inicial =
    nombre.trim().charAt(0).toUpperCase() || "M";

  const fotoValida = urlSegura(foto);

  return (
    <div
      className="relative isolate min-h-dvh overflow-hidden"
      style={{ backgroundColor: fondo }}
    >
      {/* Fondo decorativo superior */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[245px] overflow-hidden sm:h-[285px]">
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(125deg, ${color} 0%, #4ade80 100%)`,
          }}
        />

        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[45px] border-white/10" />

        <div className="absolute -left-20 top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

        <svg
          className="absolute bottom-[-1px] left-0 h-20 w-full sm:h-28"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,60 C320,170 560,5 900,80 C1130,135 1300,115 1440,20 L1440,160 L0,160 Z"
            fill={fondo}
          />
        </svg>
      </div>

      <main className="relative mx-auto flex w-full max-w-[660px] flex-col items-center px-5 pb-24 pt-12 sm:px-8 sm:pt-14">
        {/* Perfil */}
        <section className="flex w-full flex-col items-center text-center">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (!modoEditor) return;

                seleccionar("perfil");
                setMostrarOpcionesFoto((actual) => !actual);
              }}
              disabled={!modoEditor}
              aria-label={
                modoEditor
                  ? "Editar fotografía de perfil"
                  : "Fotografía de perfil"
              }
              className={`relative flex h-40 w-40 items-center justify-center overflow-hidden rounded-full border-[7px] border-white bg-gray-100 shadow-[0_18px_45px_rgba(0,0,0,0.16)] sm:h-44 sm:w-44 ${
                modoEditor
                  ? "cursor-pointer transition hover:scale-[1.03] hover:ring-4 hover:ring-green-200"
                  : "cursor-default"
              }`}
            >
              {fotoValida && !errorFoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={fotoValida}
                  alt={`Foto de perfil de ${nombre}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={() => setErrorFoto(true)}
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-gray-50 to-gray-200 text-gray-400">
                  <UserRound size={48} strokeWidth={1.5} />
                  <span className="text-xl font-bold">
                    {inicial}
                  </span>
                </div>
              )}
            </button>

            {modoEditor && (
              <span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white shadow-md">
                Cambiar foto
              </span>
            )}
          </div>

          {modoEditor && mostrarOpcionesFoto && (
            <div className="mt-6 w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-xl">
              <h3 className="text-sm font-bold text-gray-900">
                Fotografía de perfil
              </h3>

              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                Elige qué imagen quieres mostrar en tu página
                pública.
              </p>

              {fotoGoogle && (
                <button
                  type="button"
                  onClick={elegirFotoGoogle}
                  disabled={!onCambiarFoto}
                  className="mt-4 flex w-full items-center gap-3 rounded-xl border border-gray-200 p-3 text-left transition hover:border-green-400 hover:bg-green-50 disabled:opacity-50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fotoGoogle}
                    alt="Tu foto de Google"
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 rounded-full bg-gray-100 object-cover"
                  />

                  <span className="flex-1 text-sm font-semibold text-gray-800">
                    Usar mi foto de Google
                  </span>

                  {foto === fotoGoogle && (
                    <Check size={19} className="text-green-600" />
                  )}
                </button>
              )}

              {!fotoGoogle && (
                <p className="mt-4 rounded-xl bg-gray-50 p-3 text-xs text-gray-500">
                  No encontramos una fotografía de Google en
                  esta sesión.
                </p>
              )}

              <button
                type="button"
                onClick={quitarFoto}
                disabled={!onCambiarFoto}
                className="mt-2 flex w-full items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                <UserRound size={19} />
                Mostrar avatar predeterminado
              </button>

              <p className="mt-3 text-xs text-gray-400">
                La galería gratuita de Linkes.bio se añadirá
                próximamente.
              </p>

              {!onCambiarFoto && (
                <p className="mt-2 text-xs text-amber-700">
                  Conectaremos esta opción al guardado cuando
                  integremos la plantilla con el editor.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={!modoEditor}
            onClick={() => seleccionar("perfil")}
            className={`mt-8 max-w-full text-center ${
              modoEditor
                ? "cursor-pointer rounded-xl px-3 py-2 transition hover:bg-gray-100"
                : "cursor-default"
            }`}
          >
            <h1 className="break-words text-3xl font-extrabold tracking-tight text-gray-950 sm:text-4xl">
              {nombre}
            </h1>

            <p className="mt-2 text-lg font-medium text-gray-500 sm:text-xl">
              {profesion}
            </p>

            <p className="mx-auto mt-4 max-w-lg text-[15px] leading-7 text-gray-600 sm:text-base">
              {descripcion}
            </p>
          </button>
        </section>

        {/* Enlaces */}
        <section
          className="mt-9 flex w-full flex-col gap-3"
          aria-label="Enlaces principales"
        >
          {enlaces.map((enlace) => {
            const Icono =
              ICONOS[enlace.icono] ?? Globe2;

            const destacado = Boolean(enlace.destacado);

            const clases = `group flex min-h-[68px] w-full items-center gap-4 rounded-[22px] border px-5 py-4 text-left transition-all duration-200 ${
              destacado
                ? "shadow-[0_9px_24px_rgba(0,0,0,0.12)] hover:brightness-95"
                : "shadow-[0_4px_14px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:shadow-lg"
            }`;

            const estilo = destacado
              ? {
                  backgroundColor: color,
                  borderColor: color,
                  color: "#ffffff",
                }
              : {
                  backgroundColor: "#ffffff",
                  borderColor: "#e5e7eb",
                  color: "#111827",
                };

            const contenido = (
              <>
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    destacado
                      ? "bg-white/20"
                      : "bg-gray-100"
                  }`}
                >
                  <Icono size={24} strokeWidth={1.9} />
                </span>

                <span className="min-w-0 flex-1 text-center text-[15px] font-bold leading-snug sm:text-base">
                  {enlace.texto}
                </span>

                <ArrowUpRight
                  size={20}
                  className="shrink-0 opacity-70 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </>
            );

            const destino = urlSegura(enlace.url);

            return modoEditor ? (
              <button
                key={enlace.id}
                type="button"
                onClick={() => seleccionar(enlace.id)}
                className={`${clases} hover:ring-2 hover:ring-green-300`}
                style={estilo}
              >
                {contenido}
              </button>
            ) : destino ? (
              <a
                key={enlace.id}
                href={destino}
                target="_blank"
                rel="noopener noreferrer"
                className={clases}
                style={estilo}
              >
                {contenido}
              </a>
            ) : (
              <div
                key={enlace.id}
                className={`${clases} cursor-default`}
                style={estilo}
              >
                {contenido}
              </div>
            );
          })}
        </section>

        {/* Redes sociales */}
        <section
          className="mt-12 flex flex-wrap items-center justify-center gap-3"
          aria-label="Redes sociales"
        >
          {REDES.map(({ id, nombre: red, Icono }) => {
            const enlace = enlaces.find(
              (item) => item.icono === id && urlSegura(item.url),
            );

            const contenido = (
              <Icono size={21} strokeWidth={1.9} />
            );

            const clases =
              "flex h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 bg-white text-gray-700 shadow-sm transition hover:-translate-y-1 hover:border-green-300 hover:text-green-600";

            if (modoEditor) {
              return (
                <button
                  key={id}
                  type="button"
                  title={red}
                  aria-label={`Editar ${red}`}
                  onClick={() =>
                    seleccionar(enlace?.id ?? "redes")
                  }
                  className={clases}
                >
                  {contenido}
                </button>
              );
            }

            if (!enlace) return null;

            return (
              <a
                key={id}
                href={urlSegura(enlace.url)}
                target="_blank"
                rel="noopener noreferrer"
                title={red}
                aria-label={red}
                className={clases}
              >
                {contenido}
              </a>
            );
          })}
        </section>

        {/* Marca Linkes.bio */}
        <div className="mt-14 flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 shadow-sm">
          <Globe2 size={15} className="text-green-600" />
          <span className="text-xs font-semibold text-gray-500">
            Creado con{" "}
            <span className="font-extrabold text-gray-800">
              Linkes.bio
            </span>
          </span>
        </div>
      </main>

      {/* Decoración inferior */}
      <svg
        className="pointer-events-none absolute bottom-0 left-0 -z-10 h-14 w-full"
        viewBox="0 0 1440 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,65 C360,0 750,120 1440,35 L1440,100 L0,100 Z"
          fill={color}
          opacity="0.85"
        />
      </svg>
    </div>
  );
}
