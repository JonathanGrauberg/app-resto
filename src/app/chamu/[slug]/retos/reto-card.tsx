"use client";

import { useState, useTransition } from "react";
import { Camera, Heart, Monitor, Trash2 } from "lucide-react";
import { cn } from "@/lib/format";
import { removeEntry, submitEntry, toggleVote } from "../actions";
import { ChamuCamera } from "../camera";
import { popBtn, pop } from "../ui";

const COLORS = ["bg-[#ff8a3d]", "bg-pop-teal", "bg-pop-pink", "bg-chamu"];

export function RetoCard({
  slug,
  index,
  challenge,
  entry,
  gallery,
}: {
  slug: string;
  index: number;
  challenge: { id: string; title: string; prize: string | null; count: number; publicVote: boolean };
  entry: { photo: string; winner: boolean; onScreen: boolean } | null;
  gallery: { id: string; photo: string; name: string; votes: number; voted: boolean; mine: boolean; winner: boolean }[];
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
      <div className="mt-2 flex flex-wrap gap-1.5">
        {challenge.prize && <span className="rounded-full border-2 border-black bg-white px-3 py-1 text-sm font-black">🎁 {challenge.prize}</span>}
        <span className="rounded-full border-2 border-black bg-black px-3 py-1 text-sm font-black text-white">
          {challenge.publicVote ? "❤️ Vota la gente" : "🏠 Elige la casa"}
        </span>
      </div>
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
              ) : challenge.publicVote ? (
                "Gana la más votada (el local entrega el premio)."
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

      {challenge.publicVote && gallery.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-black">Votá las fotos ❤️</p>
          <ul className="grid grid-cols-2 gap-2.5">
            {gallery.map((g) => (
              <li key={g.id} className="overflow-hidden rounded-2xl border-[3px] border-black bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.photo} alt={`Foto de ${g.name}`} className="aspect-square w-full object-cover" />
                <div className="flex items-center gap-1.5 p-1.5">
                  <span className="min-w-0 flex-1 truncate text-xs font-black">
                    {g.winner && "🏆 "}
                    {g.mine ? "Tu foto" : g.name}
                  </span>
                  {g.mine ? (
                    <span className="flex items-center gap-1 px-1.5 text-xs font-black">
                      <Heart className="size-3.5 fill-current text-pop-pink" aria-hidden /> {g.votes}
                    </span>
                  ) : (
                    <button
                      disabled={pending}
                      onClick={() => start(async () => setMsg(await toggleVote(slug, g.id)))}
                      aria-pressed={g.voted}
                      aria-label={g.voted ? `Sacar tu voto a ${g.name}` : `Votar la foto de ${g.name}`}
                      className={cn("flex items-center gap-1 rounded-full border-2 border-black px-2 py-0.5 text-xs font-black", g.voted ? "bg-pop-pink" : "bg-white")}
                    >
                      <Heart className={cn("size-3.5", g.voted && "fill-current")} aria-hidden /> {g.votes}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {camera && (
        <ChamuCamera
          title={challenge.title}
          size={720}
          initialFacing="environment"
          flip
          note={
            challenge.publicVote
              ? "Solo con la cámara, en el momento. La ve todo el Chamu para votar y puede salir en la pantalla del bar."
              : "Solo con la cámara, en el momento. La ve el local y puede salir en la pantalla del bar."
          }
          onClose={() => setCamera(false)}
          onShot={send}
        />
      )}
    </li>
  );
}
