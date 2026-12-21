import { NextResponse } from "next/server";
import { inicioGoogle, opcionesMarca, ventana } from "@/lib/alta-google";

export function POST(req: Request) {
  if (req.headers.get("origin") !== "https://linkes.bio" ||
      req.headers.get("host") !== "linkes.bio") return new Response(null, {status: 403});
  const res = new NextResponse(null, {status: 204, headers: {"Cache-Control":"no-store"}});
  res.cookies.set(inicioGoogle, String(Date.now()), {
    ...opcionesMarca, httpOnly: true, maxAge: ventana
  });
  return res;
}
