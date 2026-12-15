import "./globals.css";
import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import Script from "next/script";
import { metadataLinkes } from "@/components/marketing/InicioLinkes";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL("https://linkes.bio"),
  title: "Linkes.bio | Páginas web, perfiles y tiendas online",
  description: "Crea tu página, reúne tus enlaces o vende con una tienda online en Linkes.bio.",
  applicationName: "Linkes.bio",
  icons: metadataLinkes.icons,
  manifest: metadataLinkes.manifest,
  appleWebApp: metadataLinkes.appleWebApp,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        {/* GOOGLE ANALYTICS */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-181DBYJ8QZ"
          strategy="afterInteractive"
        />

        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];

            function gtag(){
              dataLayer.push(arguments);
            }

            window.gtag = gtag;

            gtag('js', new Date());

            gtag('config', 'G-181DBYJ8QZ', {
              page_path: window.location.pathname,
            });
          `}
        </Script>

        {/* TIKTOK PIXEL - Linkes.bio */}
        <Script id="tiktok-pixel" strategy="afterInteractive">
          {`
            !function (w, d, t) {
              w.TiktokAnalyticsObject = t;
              var ttq = w[t] = w[t] || [];
              ttq.methods = [
                "page", "track", "identify", "instances", "debug", "on",
                "off", "once", "ready", "alias", "group", "enableCookie",
                "disableCookie", "holdConsent", "revokeConsent",
                "grantConsent"
              ];
              ttq.setAndDefer = function (t, e) {
                t[e] = function () {
                  t.push([e].concat(Array.prototype.slice.call(arguments, 0)));
                };
              };
              for (var i = 0; i < ttq.methods.length; i++) {
                ttq.setAndDefer(ttq, ttq.methods[i]);
              }
              ttq.instance = function (t) {
                for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) {
                  ttq.setAndDefer(e, ttq.methods[n]);
                }
                return e;
              };
              ttq.load = function (e, n) {
                var r = "https://analytics.tiktok.com/i18n/pixel/events.js";
                ttq._i = ttq._i || {};
                ttq._i[e] = [];
                ttq._i[e]._u = r;
                ttq._t = ttq._t || {};
                ttq._t[e] = +new Date();
                ttq._o = ttq._o || {};
                ttq._o[e] = n || {};
                var s = document.createElement("script");
                s.type = "text/javascript";
                s.async = true;
                s.src = r + "?sdkid=" + e + "&lib=" + t;
                var a = document.getElementsByTagName("script")[0];
                a.parentNode.insertBefore(s, a);
              };

              ttq.load('DBCCN9BC77U4SEFNFA50');
              ttq.page();
            }(window, document, 'ttq');
          `}
        </Script>
      </head>

      <body className={inter.className}>
        {children}
      </body>
    </html>
  );
}
