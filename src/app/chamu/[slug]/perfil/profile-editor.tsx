"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/format";
import { leaveChamu, updateChamuProfile } from "../actions";
import { ProfileFields, type ProfileDraft } from "../profile-fields";
import { pixel, pop, popBtn } from "../ui";

export function ProfileEditor({
  slug,
  initial,
  hidden: hidden0,
  stats,
  endsAt,
}: {
  slug: string;
  initial: ProfileDraft;
  hidden: boolean;
  stats: { likes: number; chats: number; level: number; progress: number };
  endsAt: string;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [hidden, setHidden] = useState(hidden0);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-6">
      {/* Stats tipo videojuego */}
      <div className={cn(pop, "grid grid-cols-3 gap-2 rounded-2xl bg-white p-3 text-center text-black shadow-[5px_5px_0_#fcee21]")}>
        {[
          ["NIVEL", stats.level],
          ["❤ LIKES", stats.likes],
          ["💬 CHATS", stats.chats],
        ].map(([label, n]) => (
          <div key={label}>
            <p className="text-3xl font-black">{n}</p>
            <p className={cn(pixel, "text-[8px]")}>{label}</p>
          </div>
        ))}
        <div className="col-span-3 h-3 overflow-hidden rounded-full border-2 border-black bg-black/10">
          <div className="h-full bg-pop-teal" style={{ width: `${Math.max(6, stats.progress * 100)}%` }} />
        </div>
        <p className="col-span-3 text-xs font-semibold text-black/60">Sumás con cada like que recibís y cada chat nuevo.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await updateChamuProfile(slug, { ...draft, hidden });
            setMsg(res);
            router.refresh();
          });
        }}
        className="space-y-5"
      >
        <ProfileFields value={draft} onChange={setDraft} />

        <label className="flex items-start gap-3 rounded-2xl border-2 border-white/20 bg-white/5 p-4">
          <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#fcee21]" />
          <span>
            <span className="block font-bold">👻 Modo invisible</span>
            <span className="block text-sm text-white/60">Vos ves a los demás y podés invitar, pero no aparecés en la lista de Gente.</span>
          </span>
        </label>

        {msg && <p className={cn("rounded-xl border-2 border-black px-3 py-2 text-sm font-bold text-black", msg.error ? "bg-pop-pink" : "bg-white")}>{msg.error ?? msg.ok}</p>}
        <button type="submit" disabled={pending || draft.name.trim().length < 2} className={cn(popBtn, "w-full bg-chamu py-4 shadow-[5px_5px_0_#fff]")}>
          {pending ? "Guardando…" : "Guardar"}
        </button>
      </form>

      <div className="border-t-2 border-white/10 pt-5">
        <p className="mb-3 text-sm text-white/60">Tu perfil, tus chats y tus likes se borran solos a las {endsAt}.</p>
        {confirmLeave ? (
          <div className="flex gap-2">
            <button onClick={() => setConfirmLeave(false)} className="rounded-xl px-4 font-bold text-white/70">
              Cancelar
            </button>
            <button
              onClick={() =>
                start(async () => {
                  const res = await leaveChamu(slug);
                  if (res.error) return setMsg(res);
                  router.push(`/chamu/${slug}`);
                  router.refresh();
                })
              }
              disabled={pending}
              className={cn(popBtn, "flex-1 bg-pop-pink")}
            >
              Sí, borrar todo y salir
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirmLeave(true)} className="inline-flex items-center gap-2 font-bold text-pop-pink">
            <LogOut className="size-4" aria-hidden /> Salir de Chamu y borrar mi perfil ahora
          </button>
        )}
      </div>
    </div>
  );
}
