import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const PLANTILLAS_GRATUITAS = new Set([
  "minimalista",
  "moderna",
  "profesional",
  "negocios",
  "corporativa",
  "servicios",
]);

const SLUGS_RESERVADOS = new Set([
  "www",
  "api",
  "admin",
  "app",
  "dashboard",
  "auth",
  "login",
  "registro",
  "onboarding",
  "soporte",
  "mail",
  "email",
  "static",
  "assets",
  "catalagox",
  "perfil",
]);

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión para crear una página." },
        { status: 401 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Los datos enviados no son válidos." },
        { status: 400 },
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Los datos enviados no son válidos." },
        { status: 400 },
      );
    }

    const datos = body as Record<string, unknown>;

    const nombre =
      typeof datos.nombre === "string"
        ? datos.nombre.trim()
        : "";

    const slug =
      typeof datos.slug === "string"
        ? datos.slug.trim().toLowerCase()
        : "";

    const plantillaId =
      typeof datos.plantillaId === "string"
        ? datos.plantillaId
        : "";

    const tipoEnlace =
      typeof datos.tipoEnlace === "string"
        ? datos.tipoEnlace
        : "ruta";

    if (nombre.length < 3 || nombre.length > 120) {
      return NextResponse.json(
        { error: "El nombre debe tener entre 3 y 120 caracteres." },
        { status: 400 },
      );
    }

    if (
      slug.length < 3 ||
      slug.length > 63 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    ) {
      return NextResponse.json(
        { error: "El enlace no tiene un formato válido." },
        { status: 400 },
      );
    }

    if (SLUGS_RESERVADOS.has(slug)) {
      return NextResponse.json(
        { error: "Este enlace está reservado. Elige otro." },
        { status: 400 },
      );
    }

    if (!PLANTILLAS_GRATUITAS.has(plantillaId)) {
      return NextResponse.json(
        { error: "La plantilla seleccionada no está disponible." },
        { status: 400 },
      );
    }

    if (tipoEnlace !== "ruta" && tipoEnlace !== "subdominio") {
      return NextResponse.json(
        { error: "El tipo de enlace no es válido." },
        { status: 400 },
      );
    }

    const { data: pagina, error } = await supabase.rpc(
      "crear_pagina_web",
      {
        p_nombre: nombre,
        p_slug: slug,
        p_plantilla_id: plantillaId,
        p_tipo_enlace: tipoEnlace,
      },
    );

    if (error) {
      console.error("Error al crear página:", error);

      if (error.code === "23505") {
        return NextResponse.json(
          {
            error:
              "Ya tienes una página creada o el enlace está ocupado.",
          },
          { status: 409 },
        );
      }

      return NextResponse.json(
        { error: "No pudimos crear tu página web." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        pagina,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error inesperado al crear página:", error);

    return NextResponse.json(
      { error: "Ocurrió un error al crear la página." },
      { status: 500 },
    );
  }
}