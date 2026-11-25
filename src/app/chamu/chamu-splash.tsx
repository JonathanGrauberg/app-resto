"use client";

import { useEffect, useState } from "react";
import { ChamuIntro } from "@/components/chamu-intro";
import { cn } from "@/lib/format";

/**
 * Presentación a pantalla completa: el cubo grande en el centro hace su animación y
 * espera un toque (o Enter / espacio) para entrar a la web, que ya está cargada debajo.
 */
export function ChamuSplash({ pixelFont }: { pixelFont: string }) {
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  // Mientras está la presentación, la página de abajo no se mueve.
  useEffect(() => {
    if (gone) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [gone]);

  const enter = () => {
    if (!ready || leaving) return;
    setLeaving(true);
    window.setTimeout(() => setGone(true), 750);
  };

  useEffect(() => {
    if (!ready || leaving) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      setLeaving(true);
      window.setTimeout(() => setGone(true), 750);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, leaving]);

  if (gone) return null;
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white transition-transform duration-700 ease-in",
        ready && "cursor-pointer",
        leaving && "-translate-y-full",
      )}
      onClick={enter}
    >
      <ChamuIntro className="h-[min(30vh,24vw)] text-[min(19vh,15.2vw)]" onDone={() => setReady(true)} />
      <button
        type="button"
        disabled={!ready}
        className={cn(
          pixelFont,
          "mt-[9vh] px-4 py-3 text-[11px] tracking-wider text-chamu transition-opacity duration-500 sm:text-sm",
          ready ? "animate-blink opacity-100" : "opacity-0",
        )}
      >
        ▶ TOCÁ PARA ENTRAR
      </button>
    </div>
  );
}
