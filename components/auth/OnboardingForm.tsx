"use client";
import { medir } from "@/components/analitica/Medicion";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FaGlobeAmericas, FaStore } from "react-icons/fa";
import SelectorPaises from "@/components/ui/SelectorPaises";
import { rutaInterna } from "@/lib/auth/ruta-interna";
import {
  DOMINIO_LINKES,
  esSlugSubdominio,
  normalizarDireccion,
  urlPublica,
} from "@/lib/sitios/direccion-publica";
import { guardarTipoActivo, type TipoSitio } from "@/lib/sitios/seleccion";
import { supabase } from "@/lib/supabaseClient";
import { obtenerPlantilla } from "@/lib/tienda-diseno/plantillas";
import GaleriaAlta, { type PlantillaAlta } from "./GaleriaAlta";

interface OnboardingFormProps {
  initialCountryCode: string;
  nextPath: string;
  nuevoTipo?: TipoSitio;
}

const OPCIONES_DIRECCION = [
  { dominio: DOMINIO_LINKES, formato: "subdominio" },
  { dominio: DOMINIO_LINKES, formato: "ruta" },
] as const;

type OpcionDireccion = (typeof OPCIONES_DIRECCION)[number];

function traducirError(error: unknown) {
  const mensaje =
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
      ? error.message
      : "";

  const normalizado = mensaje.toLowerCase();

  if (normalizado.includes("duplicate key")) {
    return "Ese nombre de usuario ya está en uso. Prueba otro.";
  }

  if (normalizado.includes("país seleccionado")) {
    return "Selecciona un país válido.";
  }

  if (normalizado.includes("jwt") || normalizado.includes("iniciar sesión")) {
    return "Tu sesión expiró. Inicia sesión nuevamente.";
  }

  return mensaje || "No pudimos crear tu sitio.";
}

export default function OnboardingForm({
  initialCountryCode,
  nextPath,
  nuevoTipo,
}: OnboardingFormProps) {
  const router = useRouter();
  const submittingRef = useRef(false);

  const [plantilla, setPlantilla] = useState<PlantillaAlta | null>(null);
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [opcionDireccion, setOpcionDireccion] = useState<OpcionDireccion>(
    OPCIONES_DIRECCION[0],
  );
  const [countryCode, setCountryCode] = useState(initialCountryCode);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const esPagina =
    plantilla === "bienvenida" ||
    (plantilla !== null && typeof plantilla === "object");

  const direccion = normalizarDireccion(nombreUsuario);
  const direccionValida = direccion !== "perfil" && direccion.length >= 3 && esSlugSubdominio(direccion);
  const direccionPrevia = direccionValida ? direccion : "tu-nombre";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current || !plantilla) return;

    const tipoActual: TipoSitio = esPagina ? "pagina_web" : "tienda";
    if (nuevoTipo && nuevoTipo !== tipoActual) {
      setErrorMsg("Elige una plantilla del tipo de sitio que quieres crear.");
      return;
    }
    const nombre = nombreUsuario.trim();
    const pais = countryCode.trim().toUpperCase();

    if (nombre.length < 3 || nombre.length > 63) {
      setErrorMsg("Ingresa un nombre de usuario de 3 a 63 caracteres.");
      return;
    }

    if (!direccionValida) {
      setErrorMsg("Elige un nombre que genere una dirección web válida.");
      return;
    }

    if (!pais) {
      setErrorMsg("Selecciona tu país.");
      return;
    }

    const destinoAnterior = rutaInterna(nextPath);
    const destino = esPagina
      ? plantilla === "bienvenida"
        ? "/dashboard/editor?alta=1&plantilla=bienvenida"
        : "/dashboard/editor?alta=1"
      : "/suscripcion";

    submittingRef.current = true;
    setLoading(true);
    setErrorMsg("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        const onboardingPath = `/onboarding?next=${encodeURIComponent(destinoAnterior)}`;
        router.replace(`/auth?redirect=${encodeURIComponent(onboardingPath)}`);
        return;
      }

      const { data: sitioExistente, error: errorSitioExistente } = await supabase
        .from("catalogos")
        .select("id, pago_inicial_pendiente")
        .eq("user_id", user.id)
        .eq("tipo_sitio", tipoActual)
        .maybeSingle();

      if (errorSitioExistente) throw errorSitioExistente;

      if (sitioExistente) {
        guardarTipoActivo(tipoActual);
        window.location.assign(sitioExistente.pago_inicial_pendiente ? "/suscripcion" : "/dashboard/sitios");
        return;
      }

      const temaTienda =
        typeof plantilla === "string" && plantilla !== "bienvenida"
          ? obtenerPlantilla(plantilla)
          : null;

      const { data: idNuevo, error: errorAlta } = await supabase.rpc("crear_sitio_con_dominio", {
        p_nombre: nombre,
        p_pais_code: pais,
        p_slug: direccion,
        p_formato: opcionDireccion.formato,
        p_dominio: opcionDireccion.dominio,
        p_tipo: tipoActual,
        p_plantilla: typeof plantilla === "object" ? plantilla.id : plantilla,
        p_config: temaTienda?.configInicial ?? null,
        p_version_config: temaTienda?.version_config ?? null,
      });

      if (errorAlta) throw errorAlta;
      if (typeof idNuevo !== "string" || !idNuevo) throw new Error("No pudimos confirmar la creación del sitio.");

      const { data: sitioCreado, error: errorSitioCreado } = await supabase
        .from("catalogos")
        .select("id")
        .eq("user_id", user.id)
        .eq("id", idNuevo)
        .eq("tipo_sitio", tipoActual)
        .single();

      if (errorSitioCreado) throw errorSitioCreado;

      if (!sitioCreado) {
        throw new Error("No pudimos confirmar la creación de tu sitio.");
      }

      medir("usuario_elegido");
      const siguiente = new URL(destinoAnterior, "https://linkes.bio");
      const marca = "linkes";
      if (esPagina) {
        // Preferencia visual por cuenta. Nunca determina permisos ni pagos.
        try {
          localStorage.setItem("marca-panel:" + sitioCreado.id, marca);
        } catch { /* El navegador puede bloquear el almacenamiento. */ }
        try {
          const { error } = await supabase.auth.updateUser({ data: { marca_panel: marca } });
          if (error) console.warn("No se pudo sincronizar la marca del panel.");
        } catch {
          console.warn("No se pudo sincronizar la marca del panel.");
        }
      }
      const verPlus = esPagina && marca === "linkes" && siguiente.pathname === "/suscripcion/perfil-plus";
      guardarTipoActivo(tipoActual);
      window.location.assign(verPlus ? destinoAnterior : destino);
    } catch (error: unknown) {
      setErrorMsg(traducirError(error));
      submittingRef.current = false;
      setLoading(false);
    }
  }

  if (!plantilla) {
    return (
      <GaleriaAlta
        categoriaInicial={nuevoTipo==="tienda"?"tiendas":nuevoTipo==="pagina_web"?"paginas":"todas"}
        tipoAlta={nuevoTipo}
        onElegir={setPlantilla}
      />
    );
  }

  return (
    <section className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-white via-gray-50 to-gray-200 px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-gray-200 bg-white p-6 shadow-2xl sm:p-8 md:p-10">
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setErrorMsg("");
            setPlantilla(null);
          }}
          className="mb-4 text-sm font-semibold text-green-700 hover:underline disabled:opacity-50"
        >
          ← Volver a las plantillas
        </button>

        <header className="mb-8 text-center">
          <p className="mb-3 text-sm font-semibold text-green-700">
            Paso 2 de 3
          </p>

          <div
            aria-hidden="true"
            className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 text-green-700"
          >
            {esPagina ? <FaGlobeAmericas size={24} /> : <FaStore size={24} />}
          </div>

          <h1 className="text-3xl font-extrabold text-gray-900">
            {esPagina ? "Elige tu dirección" : "Configura tu tienda"}
          </h1>

          <p className="mt-3 text-gray-500">
            {esPagina
              ? "Este será el enlace que podrás compartir. En el editor podrás cambiar los textos y publicar gratis."
              : "Completa los datos de tu tienda y elige un plan para activarla."}
          </p>
        </header>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <form className="space-y-5" onSubmit={handleSubmit} aria-busy={loading}>
          <label htmlFor="nombre-usuario" className="block">
            <span className="mb-2 block text-sm font-semibold text-gray-700">
              Ingresa tu nombre de usuario
            </span>

            <div className="flex items-center rounded-xl border border-gray-300 bg-white px-4 py-3 focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-500">
              <FaStore aria-hidden="true" className="mr-3 shrink-0 text-gray-400" />

              <input
                id="nombre-usuario"
                type="text"
                name="nombreUsuario"
                value={nombreUsuario}
                onChange={(event) => setNombreUsuario(event.target.value)}
                placeholder="Ej. Ana Fotografía"
                minLength={3}
                maxLength={63}
                autoComplete="off"
                aria-describedby="ayuda-nombre-usuario"
                disabled={loading}
                className="w-full bg-transparent text-gray-900 outline-none placeholder:text-gray-400"
                required
              />
            </div>

            <span id="ayuda-nombre-usuario" className="mt-2 block text-xs text-gray-500">
              Usaremos este nombre para completar tu dirección web.
            </span>
          </label>

          <fieldset className="space-y-2" disabled={loading}>
            <legend className="mb-2 text-sm font-semibold text-gray-700">
              Elige tu dirección web
            </legend>

            {OPCIONES_DIRECCION.map((opcion) => {
              const seleccionada =
                opcion.dominio === opcionDireccion.dominio &&
                opcion.formato === opcionDireccion.formato;

              return (
                <label
                  key={`${opcion.dominio}-${opcion.formato}`}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                    seleccionada
                      ? "border-green-600 bg-green-50"
                      : "border-gray-300 hover:border-green-500"
                  }`}
                >
                  <input
                    type="radio"
                    name="direccionPublica"
                    value={`${opcion.dominio}-${opcion.formato}`}
                    checked={seleccionada}
                    onChange={() => setOpcionDireccion(opcion)}
                    className="shrink-0 accent-green-600"
                  />

                  <span className="min-w-0 break-all text-sm font-medium text-gray-900">
                    {urlPublica(
                      direccionPrevia,
                      esPagina,
                      opcion.formato,
                      opcion.dominio,
                    )}
                  </span>
                </label>
              );
            })}
          </fieldset>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-gray-700">
              Tu país
            </span>

            <div className="flex items-center rounded-xl border border-gray-300 bg-white px-4 py-1 focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-500">
              <FaGlobeAmericas
                aria-hidden="true"
                className="mr-3 shrink-0 text-gray-400"
              />

              <SelectorPaises
                value={countryCode}
                onChange={setCountryCode}
                disabled={loading}
                required
                showPlaceholder
                className="w-full cursor-pointer bg-transparent py-3 text-gray-900 outline-none disabled:cursor-not-allowed"
              />
            </div>

            {!esPagina && (
              <span className="mt-2 block text-xs text-gray-500">
                Usaremos el país para configurar la moneda de tu tienda.
              </span>
            )}
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#16A34A] py-3 font-semibold text-white transition hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Creando tu sitio..."
              : esPagina
                ? "Continuar al editor"
                : "Ver planes de tienda"}
          </button>
        </form>
      </div>
    </section>
  );
}
