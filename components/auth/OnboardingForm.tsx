"use client";

import { rutaInterna } from "@/lib/auth/ruta-interna";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FaGlobeAmericas, FaStore } from "react-icons/fa";
import GaleriaAlta, { type PlantillaAlta } from "./GaleriaAlta";
import { obtenerPlantilla } from "@/lib/tienda-diseno/plantillas";
import SelectorPaises from "@/components/ui/SelectorPaises";
import { supabase } from "@/lib/supabaseClient";

interface OnboardingFormProps {
  initialCountryCode: string;
  nextPath: string;
}


function translateOnboardingError(message: string) {
  const normalizedMessage = message.toLowerCase();

  if (normalizedMessage.includes("duplicate key")) {
    return "Ya existe un sitio asociado con esta cuenta.";
  }

  if (normalizedMessage.includes("al menos 3 caracteres")) {
    return "El nombre debe tener al menos 3 caracteres.";
  }

  if (normalizedMessage.includes("superar 80 caracteres")) {
    return "El nombre no puede superar 80 caracteres.";
  }

  if (normalizedMessage.includes("país seleccionado")) {
    return "Selecciona un país válido.";
  }

  if (
    normalizedMessage.includes("jwt") ||
    normalizedMessage.includes("iniciar sesión")
  ) {
    return "Tu sesión expiró. Inicia sesión nuevamente.";
  }

  return message || "No pudimos crear tu sitio.";
}



export default function OnboardingForm({
  initialCountryCode,
  nextPath,
}: OnboardingFormProps) {
  const router = useRouter();
  const submittingRef = useRef(false);

  const [plantilla, setPlantilla] = useState<PlantillaAlta | null>(null);
  const esPagina = plantilla === "bienvenida" || (plantilla !== null && typeof plantilla === "object");
  const [storeName, setStoreName] = useState("");
  const [countryCode, setCountryCode] = useState(initialCountryCode);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || !plantilla) return;

    const normalizedName = storeName.trim();
    const normalizedCountry = countryCode.trim().toUpperCase();
    const destinoAnterior = rutaInterna(nextPath);
    const destination = esPagina
      ? plantilla === "bienvenida" ? "/dashboard/editor?alta=1&plantilla=bienvenida" : "/dashboard/editor?alta=1"
      : "/suscripcion";

    if (normalizedName.length < 3) {
      setErrorMsg("El nombre debe tener al menos 3 caracteres.");
      return;
    }

    if (normalizedName.length > 80) {
      setErrorMsg("El nombre no puede superar 80 caracteres.");
      return;
    }

    if (!normalizedCountry) {
      setErrorMsg("Selecciona el país de tu negocio.");
      return;
    }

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

      // Si la tienda ya existe, entramos sin enviar otra conversión.
      const { data: existingStore, error: existingStoreError } = await supabase
        .from("catalogos")
        .select("id, pago_inicial_pendiente")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existingStoreError) throw existingStoreError;

      if (existingStore) {
        router.replace(existingStore.pago_inicial_pendiente ? "/suscripcion" : destinoAnterior);
        router.refresh();
        return;
      }

      const datosSitio = {
        p_nombre: normalizedName,
        p_pais_code: normalizedCountry,
      };

      const temaTienda = typeof plantilla === "string" && plantilla !== "bienvenida"
        ? obtenerPlantilla(plantilla)
        : null;
      const { error: onboardingError } =
        typeof plantilla === "object"
          ? await supabase.rpc("crear_pagina_con_plantilla", { ...datosSitio, p_plantilla: plantilla.id })
          : !temaTienda
            ? await supabase.rpc("crear_pagina_en_catalogos", datosSitio)
            : await supabase.rpc("crear_tienda_con_plantilla", {
              ...datosSitio,
              p_plantilla: plantilla,
              p_config: temaTienda.configInicial,
              p_version_config: temaTienda.version_config,
            });

      if (onboardingError) throw onboardingError;

      // Confirmamos que la tienda quedó guardada.
      const { data: createdStore, error: createdStoreError } = await supabase
        .from("catalogos")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (createdStoreError) throw createdStoreError;

      if (!createdStore) {
        throw new Error("No pudimos confirmar la creación de tu sitio.");
      }

      router.replace(destination);
      router.refresh();
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : typeof error === "object" &&
              error !== null &&
              "message" in error &&
              typeof error.message === "string"
            ? error.message
            : "No pudimos crear tu sitio.";

      setErrorMsg(translateOnboardingError(message));
      submittingRef.current = false;
      setLoading(false);
    }
  };

  if (!plantilla) {
    const preferencia = new URL(nextPath, "https://catalagox.com").searchParams.get("plantillas");
    const categoriaInicial = preferencia === "paginas" || preferencia === "tiendas" ? preferencia : "todas";
    return <GaleriaAlta categoriaInicial={categoriaInicial} onElegir={setPlantilla} />;
  }

  return (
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
      <div className="mb-8 text-center">
        <p className="mb-3 text-sm font-semibold text-green-700">Paso 2 de 3</p>
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 text-green-700">
          {esPagina ? <FaGlobeAmericas size={24} /> : <FaStore size={24} />}
        </div>

        <h1 className="text-3xl font-extrabold text-gray-900">
          Crea tu sitio
        </h1>

        <p className="mt-3 text-gray-500">
          {esPagina ? "Completa los datos de tu página." : "Completa los datos de tu tienda y elige un plan para activarla."}
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
        >
          {errorMsg}
        </div>
      )}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-gray-700">
            Nombre de tu página
          </span>

          <div className="flex items-center rounded-xl border border-gray-300 bg-white px-4 py-3 focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-500">
            <FaStore className="mr-3 shrink-0 text-gray-400" />

            <input
              type="text"
              name="storeName"
              value={storeName}
              onChange={(event) => setStoreName(event.target.value)}
              placeholder={esPagina ? "Ej: Mi negocio" : "Ej: Tienda Yelimar"}
              minLength={3}
              maxLength={80}
              autoComplete="organization"
              disabled={loading}
              className="w-full bg-transparent text-gray-900 outline-none placeholder:text-gray-400"
              required
            />
          </div>

          <p className="mt-2 text-xs text-gray-500">
            Podrás cambiar este nombre más adelante.
          </p>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-gray-700">
            País de tu negocio
          </span>

          <div className="flex items-center rounded-xl border border-gray-300 bg-white px-4 py-1 focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-500">
            <FaGlobeAmericas className="mr-3 shrink-0 text-gray-400" />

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
            <p className="mt-2 text-xs text-gray-500">
              Usaremos el país para configurar la moneda de tu tienda.
            </p>
          )}
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#16A34A] py-3 font-semibold text-white transition hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Creando tu sitio..." : esPagina ? "Crear mi página" : "Continuar al pago"}
        </button>
      </form>
    </div>
  );
}
