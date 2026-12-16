"use client";

import { useEffect, useRef, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";

const WHATSAPP_URL =
  "https://wa.me/5491176617374?text=Hola!%20Me%20gustar%C3%ADa%20que%20me%20ayudes%20a%20crear%20mi%20sitio%20en%20Linkes.bio.";

export default function FloatingWhatsapp() {
  const drag = useRef({ id: -1, x: 0, y: 0, moved: false });
  const [isExpanded, setIsExpanded] = useState(false);

  // Se abre durante 3.5 segundos y vuelve a abrirse cada 25 segundos.
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    setIsExpanded(true);

    const runCycle = () => {
      timeoutId = setTimeout(() => {
        setIsExpanded(false);

        timeoutId = setTimeout(() => {
          setIsExpanded(true);
          runCycle();
        }, 25_000);
      }, 3_500);
    };

    runCycle();

    return () => {
      clearTimeout(timeoutId);
    };
  }, []);

  return (
    <a
      draggable={false}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return;
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e => {
        const d = drag.current;
        if (d.id !== e.pointerId) return;
        if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
        d.moved = true;
        const a = e.currentTarget;
        const x = Math.max(8, Math.min(innerWidth - a.offsetWidth - 8, e.clientX - a.offsetWidth / 2));
        a.style.left = x + "px";
        a.style.right = "auto";
        a.style.bottom = "clamp(8px, " + (innerHeight - e.clientY - a.offsetHeight / 2) + "px, 100dvh - 72px)";
      }}
      onLostPointerCapture={e => {
        const d = drag.current;
        if (d.id !== e.pointerId) return;
        d.id = -1;
        if (!d.moved) return;
        const a = e.currentTarget;
        const left = a.getBoundingClientRect().left + a.offsetWidth / 2 < innerWidth / 2;
        a.style.left = left ? "16px" : "auto";
        a.style.right = left ? "auto" : "16px";
      }}
      onClick={e => {
        if (drag.current.moved && e.detail > 0) e.preventDefault();
      }}
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar por WhatsApp"
        className="
          fixed bottom-6 right-6 z-[100] touch-none select-none max-w-[calc(100vw-32px)]
          group
          flex
          items-center
          justify-center
          overflow-hidden
          rounded-full
          bg-[var(--marketing-primary)]
          p-3.5
          text-[var(--marketing-text-dark)]
          shadow-[0_10px_25px_color-mix(in_srgb,var(--marketing-primary)_40%,transparent)]
          transition-transform
          duration-300
          hover:scale-105
          hover:shadow-[0_15px_30px_color-mix(in_srgb,var(--marketing-primary)_60%,transparent)]
          active:scale-95
        "
      >
        <FaWhatsapp
          aria-hidden="true"
          className="
            shrink-0
            text-2xl
            text-[var(--marketing-text-dark)]
            sm:text-3xl
          "
        />

        <span
          aria-hidden="true"
          className={`overflow-hidden whitespace-nowrap text-xs font-semibold sm:text-sm motion-safe:transition-[max-width,margin] duration-500 ${isExpanded ? "max-w-56 ml-2" : "max-w-0 ml-0"}`}
        >
          ¿Te ayudo a crear tu sitio?
        </span>
    </a>
  );
}
