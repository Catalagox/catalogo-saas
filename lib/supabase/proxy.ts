import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY",
    );
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  /*
   * getUser() valida la sesión contra Supabase.
   * No sustituir por getSession() dentro del proxy.
   */
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  if (!user && pathname.startsWith("/dashboard")) {
    const authUrl = request.nextUrl.clone();

    authUrl.pathname = "/auth";
    authUrl.search = "";
    authUrl.searchParams.set("redirect", `${pathname}${search}`);

    return NextResponse.redirect(authUrl);
  }

  // Solo para suprimir medición. Nunca se usa como permiso de acceso.
  if (request.headers.get("host") === "linkes.bio") {
    const excluir = !!user && user.id === process.env.LINKES_ADMIN_USER_ID?.trim();
    const marca = "__Host-linkes-sin-ga";
    if (excluir !== (request.cookies.get(marca)?.value === "1")) {
      response.cookies.set(marca, excluir ? "1" : "", {
        path: "/", secure: true, sameSite: "lax", ...(excluir ? {} : {maxAge: 0})
      });
    }
  }
  return response;
}