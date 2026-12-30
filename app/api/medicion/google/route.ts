import { NextResponse } from "next/server";
import { inicioGoogle, opcionesMarca, ventana } from "@/lib/alta-google";
import { permisoMedicion } from "@/lib/medicion/consentimiento";

export function POST(req: Request) {
  if (req.headers.get("origin") !== "https://linkes.bio" ||
      req.headers.get("host") !== "linkes.bio") return new Response(null, {status: 403});
  const consentimiento = permisoMedicion(req.headers.get("cookie") || "");
  if (!consentimiento) return new Response(null, {status: 204, headers: {"Cache-Control": "no-store"}});
  const res = new NextResponse(null, {status: 204, headers: {"Cache-Control":"no-store"}});
  res.cookies.set(inicioGoogle, String(Date.now()) + ":" + consentimiento, {
    ...opcionesMarca, httpOnly: true, maxAge: ventana
  });
  return res;
}
