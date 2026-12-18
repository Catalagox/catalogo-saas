"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type API = {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
};
export const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

export default function Verificacion({ onToken, onFailure }: { onFailure: (failed: boolean) => void; onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { onFailure(failed); }, [failed, onFailure]);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!siteKey || !ready || !ref.current) return;
    const api = (window as Window & {turnstile?: API}).turnstile;
    if (!api) { setFailed(true); return; }
    let active = true;
    const fail = () => {
      if (active) { onToken(""); setFailed(true); }
      return true;
    };
    try {
      const id = api.render(ref.current, {
        sitekey: siteKey, language: "es", theme: "auto",
        retry: "never",
        callback: (value: string) => { if (active) {setFailed(false); onToken(value);} },
        "expired-callback": fail, "error-callback": fail, "timeout-callback": fail,
      });
      return () => { active = false; api.remove(id); };
    } catch { fail(); }
  }, [ready, retry, onToken]);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setFailed(true), 15000);
    return () => clearTimeout(timer);
  }, [ready]);
  if (!siteKey) return null;
  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      onReady={() => { setReady(true); setFailed(false); }} onError={() => setFailed(true)} />
    <div ref={ref} />
    {failed && <p role="alert">Verificación vencida o no disponible. <button type="button"
      className="underline" onClick={() => {
        if (!ready) { window.location.reload(); return; }
        onToken(""); setFailed(false); setRetry(n => n+1);
      }}>{ready ? "Reintentar" : "Recargar página"}</button></p>}
  </>;
}
