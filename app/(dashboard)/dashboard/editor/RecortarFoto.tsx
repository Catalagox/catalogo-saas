"use client";

import { useEffect, useRef, useState } from "react";

const lado = 720;
const centro = { x: 0, y: 0 };

function limitar(valor: number, dimension: number) {
  const limite = Math.max(0, (dimension - lado) / 2);
  return Math.max(-limite, Math.min(limite, valor));
}

export default function RecortarFoto({ archivo, cerrar, confirmar }: {
  archivo: File;
  cerrar: () => void;
  confirmar: (foto: File) => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const arrastre = useRef<{ id: number; x: number; y: number } | null>(null);
  const [imagen, setImagen] = useState<HTMLImageElement>();
  const [zoom, setZoom] = useState(1);
  const [posicion, setPosicion] = useState(centro);
  const [error, setError] = useState("");
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    dialogo.current?.showModal();
    const url = URL.createObjectURL(archivo);
    const foto = new Image();
    foto.onload = () => setImagen(foto);
    foto.onerror = () => setError("No pudimos abrir la imagen. Elige un JPG, PNG o WebP válido.");
    foto.src = url;
    return () => {
      foto.onload = null;
      foto.onerror = null;
      URL.revokeObjectURL(url);
    };
  }, [archivo]);

  const escala = imagen ? (lado / Math.min(imagen.naturalHeight, imagen.naturalWidth)) * zoom : 1;
  const ancho = (imagen?.naturalWidth ?? lado) * escala;
  const alto = (imagen?.naturalHeight ?? lado) * escala;

  function mover(dx: number, dy: number) {
    setPosicion(({ x, y }) => ({ x: limitar(x + dx, ancho), y: limitar(y + dy, alto) }));
  }

  useEffect(() => {
    const ctx = lienzo.current?.getContext("2d");
    if (!ctx || !imagen) return;
    ctx.clearRect(0, 0, lado, lado);
    ctx.drawImage(imagen, (lado - ancho) / 2 + posicion.x, (lado - alto) / 2 + posicion.y, ancho, alto);
  }, [imagen, ancho, alto, posicion]);

  function aplicar() {
    if (!lienzo.current || !imagen || procesando) return;
    setProcesando(true);
    lienzo.current.toBlob((blob) => {
      if (!blob || blob.size > 2 * 1024 * 1024) {
        setError("No pudimos preparar el recorte. Prueba con otra imagen.");
        setProcesando(false);
        return;
      }
      const extension = blob.type === "image/webp" ? "webp" : "png";
      confirmar(new File([blob], `foto-perfil.${extension}`, { type: blob.type }));
    }, "image/webp", 0.92);
  }

  return (
    <dialog ref={dialogo} aria-labelledby="recorte-foto-titulo"
      onCancel={(evento) => { evento.preventDefault(); if (!procesando) cerrar(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-gray-900 shadow-xl backdrop:bg-black/60">
      <h2 id="recorte-foto-titulo" className="text-lg font-semibold">Ajustar foto</h2>
      <p className="mb-4 mt-1 text-sm text-gray-600">Arrastra para centrar la imagen o usa las flechas. Ajusta el zoom para encuadrarla.</p>
      <div className="relative mx-auto max-w-xs overflow-hidden rounded-xl bg-gray-100">
        <canvas ref={lienzo} width={lado} height={lado} tabIndex={0} aria-label="Encuadre de la foto"
          className="block aspect-square w-full touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={(evento) => {
            if (!imagen || !evento.isPrimary || evento.button !== 0) return;
            evento.currentTarget.setPointerCapture(evento.pointerId);
            arrastre.current = { id: evento.pointerId, x: evento.clientX, y: evento.clientY };
          }}
          onPointerMove={(evento) => {
            const anterior = arrastre.current;
            if (anterior?.id !== evento.pointerId) return;
            const factor = lado / evento.currentTarget.getBoundingClientRect().width;
            mover((evento.clientX - anterior.x) * factor, (evento.clientY - anterior.y) * factor);
            arrastre.current = { id: anterior.id, x: evento.clientX, y: evento.clientY };
          }}
          onLostPointerCapture={() => { arrastre.current = null; }}
          onKeyDown={(evento) => {
            const pasos: Record<string, [number, number]> = {
              ArrowUp: [0, -12], ArrowDown: [0, 12], ArrowLeft: [-12, 0], ArrowRight: [12, 0],
            };
            const paso = pasos[evento.key];
            if (!paso) return;
            evento.preventDefault();
            mover(...paso);
          }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/90 shadow-[0_0_0_200px_#0005]" />
      </div>
      <label className="mt-4 flex items-center gap-3 text-sm">
        Zoom
        <input type="range" min={1} max={3} step={0.01} value={zoom} disabled={!imagen || procesando}
          className="min-w-0 flex-1 accent-green-600"
          onChange={(evento) => {
            const nuevo = evento.target.valueAsNumber;
            const proporcion = nuevo / zoom;
            setPosicion(({ x, y }) => ({
              x: limitar(x * proporcion, ancho * proporcion),
              y: limitar(y * proporcion, alto * proporcion),
            }));
            setZoom(nuevo);
          }} />
      </label>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" disabled={procesando} onClick={cerrar} className="rounded-lg border px-4 py-2 text-sm">Cancelar</button>
        <button type="button" disabled={!imagen || procesando} onClick={aplicar}
          className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          Usar esta foto
        </button>
      </div>
    </dialog>
  );
}
