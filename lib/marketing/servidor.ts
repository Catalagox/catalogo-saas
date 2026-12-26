import "server-only";
import { createClient } from "@/lib/supabase/server";

export function hostMarketing(host: string | null) {
  return !!host && /^(linkes\.bio|(?:localhost|127\.0\.0\.1)(?::\d+)?)$/.test(host);
}
export function mismoOrigen(req: Request) {
  const host = req.headers.get("host");
  return hostMarketing(host) && req.headers.get("origin") === (host === "linkes.bio" ? "https://" : "http://") + host;
}
export async function usuarioMarketing() {
  const {data:{user},error} = await (await createClient()).auth.getUser();
  return error ? null : user;
}
export async function administradorMarketing() {
  const owner = process.env.LINKES_ADMIN_USER_ID?.trim();
  const user = owner ? await usuarioMarketing() : null;
  return user && user.id === owner ? user : null;
}
export function configurarPrueba() {
  const key = process.env.LINKES_MARKETING_RESEND_API_KEY?.trim();
  const email = process.env.LINKES_MARKETING_TEST_EMAIL?.trim();
  if (!key || !/^re_[A-Za-z0-9_-]+$/.test(key) || !email ||
      !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) return null;
  return {key,email};
}
export const noCache = {"Cache-Control":"private, no-store"};
export function json(data: unknown, status=200) {
  return Response.json(data,{status,headers:noCache});
}
