
import { altaGoogle, inicioGoogle, esAltaGoogle, opcionesMarca } from "@/lib/alta-google";
import { permisoMedicion } from "@/lib/medicion/consentimiento";
import { rutaInterna } from "@/lib/auth/ruta-interna";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function responderRedireccion(ruta: string): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: ruta, "Cache-Control": "no-store" } });
}

function errorAutenticacion(mensaje: string): NextResponse {
  return responderRedireccion(`/auth?${new URLSearchParams({ error: mensaje })}`);
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = rutaInterna(
    request.nextUrl.searchParams.get("next"),
  );

  const providerError =
    request.nextUrl.searchParams.get("error_description") ||
    request.nextUrl.searchParams.get("error");

  if (providerError) {
    return errorAutenticacion("No se pudo completar la autenticación.");
  }

  if (!code) {
    return errorAutenticacion("El enlace de autenticación no es válido o está incompleto.");
  }

  const supabase = await createClient();

  const { error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    console.error(
      "Error intercambiando el código de autenticación:",
      exchangeError.message,
    );

    return errorAutenticacion("El enlace expiró o ya fue utilizado. Inténtalo nuevamente.");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return errorAutenticacion("No se pudo iniciar la sesión.");
  }

  const respuesta = responderRedireccion(next);
  const inicio = request.cookies.get(inicioGoogle)?.value;
  if (inicio && request.headers.get("host") === "linkes.bio") {
    respuesta.cookies.set(inicioGoogle, "", { ...opcionesMarca, httpOnly: true, maxAge: 0 });
    const consentimiento = permisoMedicion(request.headers.get("cookie") || "");
    const [momento, permisoInicio, ...resto] = inicio.split(":");
    const nueva = !!consentimiento && permisoInicio === consentimiento && resto.length === 0 &&
      user.id !== process.env.LINKES_ADMIN_USER_ID?.trim() && esAltaGoogle(momento, user, Date.now());
    respuesta.cookies.set(altaGoogle, nueva && consentimiento ? consentimiento : "", {
      ...opcionesMarca, maxAge: nueva ? 60 : 0
    });
  }
  return respuesta;
}
