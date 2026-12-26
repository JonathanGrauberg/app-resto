"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Maximize } from "lucide-react";
import { chamuFont, chamuPixel } from "@/app/chamu/fonts";
import { ChamuMark } from "@/components/chamu-mark";
import { useNow } from "@/components/sala/sala-utils";
import { cn } from "@/lib/format";
import { useLive } from "@/lib/realtime/use-live";

type Msg = { id: string; author: string; text: string; at: string };
type Spotlight = { id: string; photo: string; name: string; title: string; winner: boolean };
type Bg = "puntitos" | "foto" | "camara";

/** Colores pop de Chamu: cada mensaje toma uno fijo según su id. */
const COLORS = ["#ff5fa2", "#fcee21", "#2ec4b6", "#7ed957", "#ff8a3d", "#b69cff"];
const hashOf = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Color de cada mensaje: fijo según su id, pero nunca igual al de arriba. */
function colorsFor(ids: string[]) {
  const out: string[] = [];
  for (const id of ids) {
    let i = hashOf(id) % COLORS.length;
    if (out.length && COLORS[i] === out[out.length - 1]) i = (i + 1) % COLORS.length;
    out.push(COLORS[i]);
  }
  return out;
}

function ago(iso: string, now: number | null) {
  if (now === null) return "";
  const min = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  return h === 1 ? "hace 1 h" : `hace ${h} h`;
}

/**
 * Pantalla gigante de Chamu (la tele del bar): mensajes en tarjetas de colores, la foto de un reto y el QR.
 * El fondo se elige en la misma tele (puntitos, foto del local o la cámara en vivo) y queda guardado en ese equipo.
 */
export function ChamuScreen({
  state,
  opensAt,
  code,
  channel,
  venue,
  cover,
  qr,
  joinHost,
  entryCode,
  messages,
  spotlight,
}: {
  state: "OPEN" | "PAUSED" | "CLOSED";
  opensAt: string | null;
  code: string;
  channel: string;
  venue: string;
  cover: string | null;
  qr: string;
  joinHost: string;
  /** "Solo gente en el local": código para entrar (cambia cada 10 minutos). */
  entryCode?: string | null;
  messages: Msg[];
  spotlight: Spotlight | null;
}) {
  useLive({ scope: "muro", code, channel, fallbackMs: 4_000 });
  const router = useRouter();
  // El código de entrada cambia cada 10 minutos: la tele se pone al día sola.
  useEffect(() => {
    if (!entryCode) return;
    const id = setInterval(() => router.refresh(), 60_000);
    return () => clearInterval(id);
  }, [entryCode, router]);
  const now = useNow(20_000);
  const [bg, setBg] = useState<Bg>("puntitos");
  const [camError, setCamError] = useState(false);
  const [controls, setControls] = useState(true);
  const video = useRef<HTMLVideoElement>(null);

  // Fondo guardado en esta tele.
  useEffect(() => {
    const saved = localStorage.getItem("chamu-screen-bg") as Bg | null;
    if (saved === "puntitos" || saved === "camara" || (saved === "foto" && cover)) setTimeout(() => setBg(saved), 0);
  }, [cover]);

  const choose = (b: Bg) => {
    setBg(b);
    setCamError(false);
    localStorage.setItem("chamu-screen-bg", b);
  };

  // Cámara en vivo como fondo (la de la compu o la tele).
  useEffect(() => {
    if (bg !== "camara") return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => setCamError(true));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [bg]);

  // Los botones se esconden solos si nadie mueve el mouse.
  useEffect(() => {
    let t = setTimeout(() => setControls(false), 4_000);
    const show = () => {
      setControls(true);
      clearTimeout(t);
      t = setTimeout(() => setControls(false), 4_000);
    };
    window.addEventListener("mousemove", show);
    window.addEventListener("touchstart", show);
    return () => {
      clearTimeout(t);
      window.removeEventListener("mousemove", show);
      window.removeEventListener("touchstart", show);
    };
  }, []);

  // Más viejo arriba, más nuevo abajo (como un chat en vivo).
  const list = [...messages].reverse();
  const colors = colorsFor(list.map((m) => m.id));
  const live = bg === "camara" && !camError;

  return (
    <div className={cn(chamuFont.className, "fixed inset-0 z-50 flex overflow-hidden bg-black text-white", !controls && "cursor-none")}>
      {/* Fondo */}
      {bg === "puntitos" || (bg === "camara" && camError) || (bg === "foto" && !cover) ? (
        <div aria-hidden className="absolute inset-0 opacity-25 [background-image:radial-gradient(#fcee21_1.5px,transparent_1.5px)] [background-size:2.2vw_2.2vw]" />
      ) : bg === "foto" && cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" aria-hidden className="absolute inset-0 size-full object-cover opacity-45" />
      ) : (
        <video ref={video} autoPlay muted playsInline aria-hidden className="absolute inset-0 size-full -scale-x-100 object-cover opacity-60" />
      )}
      {bg !== "puntitos" && <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.55),transparent_55%)]" />}

      <div className="relative flex min-w-0 flex-1 flex-col justify-end gap-[1.1vw] p-[2.5vw]">
        <header className="mb-auto flex items-center gap-[1vw]">
          <ChamuMark className="h-[4vw]" />
          <div>
            <p className={cn(chamuPixel.className, "text-[0.9vw] leading-relaxed text-chamu")}>CHAMU</p>
            <p className="text-[1.8vw] leading-none font-black">{venue}</p>
          </div>
          {live && (
            <span className={cn(chamuPixel.className, "ml-[1vw] flex items-center gap-[0.5vw] rounded-[0.4vw] bg-black/60 px-[0.8vw] py-[0.5vw] text-[0.8vw] text-white")}>
              <span className="size-[0.7vw] animate-pulse rounded-full bg-red-500" /> EN VIVO
            </span>
          )}
        </header>

        {spotlight && (
          <figure
            key={spotlight.id}
            className="absolute top-1/2 right-[2vw] w-[30vw] -translate-y-1/2 rotate-[-2deg] animate-fade-up rounded-[1.2vw] border-[0.3vw] border-black bg-[#fcee21] p-[1vw] pb-[0.8vw] text-black shadow-[0.6vw_0.6vw_0_#000]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={spotlight.photo} alt={`Foto de ${spotlight.name}`} className="aspect-square w-full rounded-[0.7vw] border-[0.2vw] border-black object-cover" />
            <figcaption className="pt-[0.8vw] text-center leading-tight">
              <span className="block text-[2vw] font-black">
                {spotlight.winner ? "🏆 " : "📸 "}
                {spotlight.name}
              </span>
              <span className="block text-[1.2vw] font-semibold opacity-70">{spotlight.title}</span>
            </figcaption>
          </figure>
        )}

        {list.length === 0 && (
          <p className="w-fit rounded-[1vw] border-[0.25vw] border-black bg-chamu px-[1.4vw] py-[0.8vw] text-[1.8vw] font-black text-black">
            Escaneá el QR y escribí el primer mensaje 🎉
          </p>
        )}
        {list.map((m, i) => {
          const newest = i === list.length - 1;
          return (
            <div
              key={m.id}
              style={{ backgroundColor: colors[i] }}
              className={cn(
                "w-fit animate-fade-up rounded-[1vw] border-[0.25vw] border-black px-[1.4vw] py-[0.7vw] text-black shadow-[0.45vw_0.45vw_0_rgba(0,0,0,0.85)]",
                i % 2 ? "rotate-[0.6deg]" : "-rotate-[0.6deg]",
                spotlight ? "max-w-[40vw]" : "max-w-[62vw]",
                !newest && i < list.length - 4 && "opacity-70",
              )}
            >
              <p className="flex items-baseline gap-[0.8vw] text-[1.05vw] font-black">
                {m.author}
                <span className={cn(chamuPixel.className, "text-[0.7vw] font-normal opacity-60")}>{ago(m.at, now).toUpperCase()}</span>
              </p>
              <p className={cn("leading-tight font-extrabold break-words", newest ? "text-[2.6vw]" : "text-[1.9vw]")}>{m.text}</p>
            </div>
          );
        })}
      </div>

      <aside className="relative flex w-[19vw] shrink-0 flex-col items-center justify-end gap-[0.8vw] p-[2.5vw]">
        <div className="rotate-[2deg] rounded-[1.2vw] border-[0.3vw] border-black bg-white p-[1vw] shadow-[0.5vw_0.5vw_0_#fcee21]">
          <div className="size-[12vw] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
        </div>
        <p className={cn(chamuPixel.className, "mt-[0.6vw] text-center text-[0.85vw] leading-relaxed text-chamu")}>SUMATE AL CHAMU</p>
        <p className="text-center text-[0.9vw] text-white/60">{joinHost}</p>
        {entryCode && (
          <div className="mt-[0.4vw] rounded-[0.8vw] border-[0.25vw] border-black bg-chamu px-[1vw] py-[0.5vw] text-center text-black shadow-[0.35vw_0.35vw_0_#fff]">
            <p className={cn(chamuPixel.className, "text-[0.6vw] leading-relaxed")}>CÓDIGO</p>
            <p className={cn(chamuPixel.className, "text-[1.8vw] leading-none tracking-[0.2em]")}>{entryCode}</p>
          </div>
        )}
      </aside>

      {state !== "OPEN" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/85 text-center backdrop-blur-sm">
          <ChamuMark className="chamu-pop h-[12vw]" />
          <p className={cn(chamuPixel.className, "mt-[3vw] text-[1.6vw] leading-relaxed text-chamu")}>{state === "PAUSED" ? "EN PAUSA" : "CHAMU CERRÓ"}</p>
          <p className="mt-[1vw] text-[4vw] leading-none font-black">{state === "PAUSED" ? "Volvemos en un ratito" : "¡Gracias por venir!"}</p>
          {state === "CLOSED" && opensAt && <p className="mt-[1.5vw] text-[1.8vw] font-bold text-white/70">Abre de nuevo a las {opensAt}</p>}
        </div>
      )}

      {/* Controles (se esconden solos) */}
      <div className={cn("absolute top-4 right-4 z-20 flex items-center gap-2 transition-opacity", controls ? "opacity-100" : "pointer-events-none opacity-0")}>
        <div className="flex rounded-full bg-white/10 p-1 text-sm backdrop-blur">
          {(
            [
              ["puntitos", "Puntitos"],
              ...(cover ? [["foto", "Foto del local"] as const] : []),
              ["camara", "Cámara"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => choose(k)}
              className={cn("rounded-full px-3 py-1.5 font-bold", bg === k ? "bg-chamu text-black" : "text-white/80 hover:text-white")}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur hover:bg-white/20"
        >
          <Maximize className="size-4" aria-hidden /> Pantalla completa
        </button>
      </div>
      {bg === "camara" && camError && controls && (
        <p className="absolute top-16 right-4 rounded-lg bg-black/70 px-3 py-2 text-sm">No pudimos abrir la cámara de este equipo. Revisá el permiso del navegador.</p>
      )}
    </div>
  );
}
