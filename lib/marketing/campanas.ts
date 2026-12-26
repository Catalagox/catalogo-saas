import "server-only";
import {createHash} from "node:crypto";
import { configurarPrueba } from "./servidor";

export function estadoEnvioReal() {
  const config=configurarPrueba();
  const secreto=process.env.LINKES_MARKETING_WEBHOOK_SECRET?.trim();
  const raw=process.env.LINKES_MARKETING_DAILY_LIMIT?.trim()||"10";
  const limite=/^\d+$/.test(raw)?Number(raw):0;
  return {
    config,
    huella: secreto ? createHash("sha256").update(secreto).digest("hex") : "",
    secreto: secreto && /^whsec_[A-Za-z0-9+/=_-]+$/.test(secreto)?secreto:null,
    limite: Number.isInteger(limite)&&limite>=1&&limite<=30?limite:0,
    habilitado: process.env.LINKES_MARKETING_LIVE_ENABLED==="true",
  };
}
export const BAJA_URL="https://linkes.bio/api/marketing/baja?token=";
