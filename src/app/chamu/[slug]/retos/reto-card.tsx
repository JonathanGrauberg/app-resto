"use client";

import { useState, useTransition } from "react";
import { Camera, Monitor, Trash2 } from "lucide-react";
import { cn } from "@/lib/format";
import { removeEntry, submitEntry } from "../actions";
import { ChamuCamera } from "../camera";
import { popBtn, pop } from "../ui";

const COLORS = ["bg-[#ff8a3d]", "bg-pop-teal", "bg-pop-pink", "bg-chamu"];

export function RetoCard({
  slug,
  index,
  challenge,
  entry,
}: {
  slug: string;
  index: number;
  challenge: { id: string; title: string; prize: string | null; count: number };
  entry: { photo: string; winner: boolean; onScreen: boolean } | null;
}) {
  const [camera, setCamera] = useState(false);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);

  const send = (photo: string) => {
    setCamera(false);
    start(async () => setMsg(await submitEntry(slug, challenge.id, photo)));
  };

  return (
    <li className={cn(pop, COLORS[index % COLORS.length], "rounded-3xl p-5 text-black")}>
      <p className="text-2xl leading-tight font-black">{challenge.title}</p>
      {challenge.prize && <p className="mt-2 inline-block rounded-full border-2 border-black bg-white px-3 py-1 text-sm font-black">🎁 {challenge.prize}</p>}
      <p className="mt-2 text-xs font-bold text-black/60">
        {challenge.count === 0 ? "Nadie se animó todavía. ¡Sé el primero!" : `${challenge.count} ${challenge.count === 1 ? "foto enviada" : "fotos enviadas"}`}
      </p>

      {entry ? (
        <div className="mt-4 flex items-center gap-3 rounded-2xl border-[3px] border-black bg-white p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={entry.photo} alt="Tu foto" className="size-20 shrink-0 rounded-xl border-2 border-black object-cover" />
          <div className="min-w-0 flex-1">
            <p className="font-black">{entry.winner ? "🏆 ¡Ganaste este reto!" : "✓ Foto enviada"}</p>
            <p className="text-xs font-semibold text-black/60">
              {entry.onScreen ? (
                <span className="inline-flex items-center gap-1">
                  <Monitor className="size-3.5" aria-hidden /> ¡Está en la pantalla!
                </span>
              ) : entry.winner ? (
                "Tu premio está arriba de todo."
              ) : (
                "El local elige al ganador."
              )}
            </p>
            {!entry.winner && (
              <div className="mt-1.5 flex gap-3 text-xs font-bold">
                <button disabled={pending} onClick={() => setCamera(true)} className="underline underline-offset-2">
                  Cambiar foto
                </button>
                <button
                  disabled={pending}
                  onClick={() => start(async () => setMsg(await removeEntry(slug, challenge.id)))}
                  className="inline-flex items-center gap-1 text-black/60"
                >
                  <Trash2 className="size-3.5" aria-hidden /> Sacarla
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <button disabled={pending} onClick={() => setCamera(true)} className={cn(popBtn, "mt-4 w-full bg-white text-lg")}>
          <Camera className="size-5" aria-hidden /> {pending ? "Enviando…" : "Sacar la foto"}
        </button>
      )}

      {msg?.error && <p className="mt-3 rounded-xl border-2 border-black bg-white px-3 py-2 text-sm font-bold text-[#d6005c]">{msg.error}</p>}
      {msg?.ok && !msg.error && <p className="mt-3 text-sm font-black">{msg.ok}</p>}

      {camera && (
        <ChamuCamera
          title={challenge.title}
          size={720}
          initialFacing="environment"
          flip
          note="Solo con la cámara, en el momento. La ve el local y puede salir en la pantalla del bar."
          onClose={() => setCamera(false)}
          onShot={send}
        />
      )}
    </li>
  );
}
