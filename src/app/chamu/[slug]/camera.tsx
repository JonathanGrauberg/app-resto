"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/format";
import { pop, popBtn } from "./ui";

/**
 * Foto de perfil SOLO con la cámara en vivo (no se elige de la galería: así es la persona que está ahí).
 * Se recorta cuadrada y se achica en el celular (360 px, JPEG) antes de enviarla.
 */
export function ChamuCamera({
  onClose,
  onShot,
  title = "Tu foto de perfil",
  size = 360,
  initialFacing = "user",
  flip = false,
  note = "Solo con la cámara, en el momento. Se borra cuando termina la noche.",
}: {
  onClose: () => void;
  onShot: (dataUrl: string) => void;
  title?: string;
  /** Lado de la foto final, en píxeles. */
  size?: number;
  initialFacing?: "user" | "environment";
  /** Botón para pasar de la cámara de adelante a la de atrás. */
  flip?: boolean;
  note?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [shot, setShot] = useState<string | null>(null);
  const [facing, setFacing] = useState(initialFacing);
  // La de adelante se ve como un espejo (como cualquier app de cámara); la de atrás, al derecho.
  const mirror = facing === "user";

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: Math.max(720, size) } }, audio: false });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play();
        }
      } catch {
        setError("No pudimos abrir la cámara. Revisá que el navegador tenga permiso para usarla.");
      }
    })();
    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing, size]);

  const take = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const side = Math.min(v.videoWidth, v.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    if (mirror) {
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, size, size);
    setShot(canvas.toDataURL("image/jpeg", 0.75));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal aria-label={title}>
      <div className={cn(pop, "w-full max-w-sm rounded-3xl bg-pop-cream p-4 text-black shadow-[6px_6px_0_#fcee21]")}>
        <div className="mb-3 flex items-center justify-between">
          <p className="font-black">{title}</p>
          <button onClick={onClose} aria-label="Cerrar" className="rounded-full p-1.5 hover:bg-black/10">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="relative aspect-square overflow-hidden rounded-2xl border-[3px] border-black bg-black">
          {shot ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shot} alt="Foto sacada" className="size-full object-cover" />
          ) : (
            <video ref={video} playsInline muted className={cn("size-full object-cover", mirror && "-scale-x-100")} />
          )}
        </div>
        {error && <p className="mt-2 rounded-xl border-2 border-black bg-pop-pink px-3 py-2 text-sm font-semibold">{error}</p>}
        <p className="mt-2 text-xs font-medium text-black/70">{note}</p>
        <div className="mt-3 flex gap-2">
          {shot ? (
            <>
              <button onClick={() => setShot(null)} className={cn(popBtn, "flex-1 bg-white")}>
                <RotateCcw className="size-4" aria-hidden /> Otra
              </button>
              <button onClick={() => onShot(shot)} className={cn(popBtn, "flex-1 bg-chamu")}>
                Usar esta
              </button>
            </>
          ) : (
            <>
              {flip && (
                <button
                  onClick={() => {
                    setError(null);
                    setFacing((f) => (f === "user" ? "environment" : "user"));
                  }}
                  aria-label="Dar vuelta la cámara"
                  title="Dar vuelta la cámara"
                  className={cn(popBtn, "bg-white px-3")}
                >
                  <RefreshCw className="size-4" aria-hidden />
                </button>
              )}
              <button onClick={take} disabled={!!error} className={cn(popBtn, "flex-1 bg-chamu")}>
                <Camera className="size-4" aria-hidden /> Sacar foto
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
