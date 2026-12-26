"use client";

import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { cn } from "@/lib/format";

/** Evento de Chrome / Edge / Android para instalar con un botón propio. */
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const DISMISS_DAYS = 14;

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isIosSafari = () => isIos() && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);

/**
 * Ofrece instalar Chamu como app: botón en Android / compu, instrucciones en iPhone.
 * - "panel": tarjeta para el dueño ("Instalá Chamu en este celular").
 * - "guest": aviso chico y opcional para la gente, con el nombre del bar.
 */
export function InstallChamu({ variant, storageKey, venue }: { variant: "panel" | "guest"; storageKey: string; venue?: string }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [help, setHelp] = useState(false);
  const key = `chamu_install_${storageKey}`;

  useEffect(() => {
    if (isStandalone()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depende de localStorage y del navegador (solo en el cliente)
    setHidden(Date.now() < Number(localStorage.getItem(key) ?? 0));
    setIos(isIosSafari());
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => {
      setPrompt(null);
      setHidden(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [key]);

  const dismiss = () => {
    localStorage.setItem(key, String(Date.now() + DISMISS_DAYS * 86_400_000));
    setHidden(true);
    setHelp(false);
  };

  const install = async () => {
    if (ios) return setHelp(true);
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    if (outcome === "dismissed") dismiss();
  };

  if (hidden || (!prompt && !ios)) return null;

  const title = variant === "panel" ? "Instalá Chamu en este celular" : "Agregalo a tu inicio";
  const text =
    variant === "panel"
      ? "Abrí el panel como una app, sin pasar por el navegador. Ideal para moderar durante la noche."
      : `Entrás al Chamu de ${venue ?? "este bar"} con un toque.`;

  return (
    <>
      <div
        role="dialog"
        aria-label={title}
        className={cn(
          "flex items-center gap-3 rounded-2xl border-[3px] border-black p-3 text-black",
          variant === "panel" ? "mb-6 bg-pop-cream shadow-[5px_5px_0_#fcee21]" : "mt-5 bg-white shadow-[4px_4px_0_#fcee21]",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ícono chico y fijo */}
        <img src="/chamu/pwa-192.png" alt="" className="size-11 shrink-0 rounded-xl border-2 border-black" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black leading-tight">{title}</p>
          <p className="mt-0.5 text-xs font-semibold text-black/60">{text}</p>
        </div>
        <button
          type="button"
          onClick={install}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border-2 border-black bg-chamu px-3 text-sm font-black"
        >
          <Download className="size-4" aria-hidden /> {ios ? "Cómo" : "Instalar"}
        </button>
        <button type="button" onClick={dismiss} aria-label="Ahora no" className="shrink-0 rounded-lg p-1 text-black/50 hover:text-black">
          <X className="size-4" aria-hidden />
        </button>
      </div>

      {help && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-3 sm:items-center" onClick={() => setHelp(false)}>
          <div className="w-full max-w-sm rounded-3xl border-[3px] border-black bg-pop-cream p-6 text-black shadow-[6px_6px_0_#fcee21]" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-black">Instalar en iPhone o iPad</p>
            <p className="mt-1 text-sm font-semibold text-black/60">En Safari son dos toques:</p>
            <ol className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-3 rounded-xl border-2 border-black bg-white p-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-chamu text-xs font-black">1</span>
                <span>
                  Tocá <Share className="inline size-4 align-text-bottom" aria-label="Compartir" /> <strong>Compartir</strong> (abajo, o arriba en iPad).
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-xl border-2 border-black bg-white p-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-chamu text-xs font-black">2</span>
                <span>
                  Elegí <SquarePlus className="inline size-4 align-text-bottom" aria-hidden /> <strong>Agregar a inicio</strong>.
                </span>
              </li>
            </ol>
            <button type="button" onClick={dismiss} className="mt-5 h-11 w-full rounded-xl border-2 border-black bg-black text-sm font-black text-chamu">
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
