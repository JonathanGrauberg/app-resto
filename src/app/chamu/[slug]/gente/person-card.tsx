"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Heart, MessageCircle, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/format";
import { answerInvite, sendInvite, toggleLike } from "../actions";
import { SafetyMenu } from "../safety-menu";
import { Avatar, pixel, pop, popBtn } from "../ui";

export type Person = {
  id: string;
  name: string;
  bio: string | null;
  photo: string | null;
  avatar: number;
  online: boolean;
  likes: number;
  chats: number;
  level: number;
  liked: boolean;
  /** none: nada · sent: le mandé invitación · received: me invitó · chat: ya chateamos · closed: chat cerrado */
  state: "none" | "sent" | "received" | "chat" | "closed";
  chatId: string | null;
  inviteId: string | null;
};

/** Tarjeta de una persona: stats tipo videojuego, like, brindis e invitar a chatear. */
export function PersonCard({ slug, person: p }: { slug: string; person: Person }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [menu, setMenu] = useState(false);
  const [liked, setLiked] = useState(p.liked);

  const run = (fn: () => Promise<{ ok?: string; error?: string; id?: string }>) =>
    start(async () => {
      setMsg(null);
      const res = await fn();
      if (res.ok === "chat" && res.id) return router.push(`/chamu/${slug}/chats/${res.id}`);
      setMsg(res.error ? { error: res.error } : res.ok && !["liked", "unliked"].includes(res.ok) ? { ok: res.ok } : null);
      router.refresh();
    });

  return (
    <article className={cn(pop, "rounded-3xl bg-pop-cream p-4 text-black shadow-[5px_5px_0_#fcee21]")}>
      <div className="flex gap-3">
        <div className="relative">
          <Avatar photo={p.photo} avatar={p.avatar} name={p.name} size={72} />
          {p.online && <span className="absolute -right-1 -bottom-1 size-4 rounded-full border-[3px] border-pop-cream bg-green-500" aria-label="En el Chamu ahora" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h2 className="mr-auto truncate text-xl font-black">{p.name}</h2>
            <button onClick={() => setMenu(true)} aria-label={`Opciones de ${p.name}`} className="-mt-1 -mr-1 rounded-full p-1.5 hover:bg-black/10">
              <MoreHorizontal className="size-5" aria-hidden />
            </button>
          </div>
          {p.bio && <p className="line-clamp-2 text-sm font-medium text-black/70">{p.bio}</p>}
          <div className={cn(pixel, "mt-2 flex flex-wrap gap-1.5 text-[8px]")}>
            <span className="rounded-md border-2 border-black bg-chamu px-1.5 py-1">NV {p.level}</span>
            <span className="rounded-md border-2 border-black bg-white px-1.5 py-1">❤ {p.likes + (liked && !p.liked ? 1 : !liked && p.liked ? -1 : 0)}</span>
            <span className="rounded-md border-2 border-black bg-white px-1.5 py-1">💬 {p.chats}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={() => {
            setLiked(!liked);
            run(() => toggleLike(slug, p.id));
          }}
          disabled={pending}
          aria-pressed={liked}
          aria-label={liked ? "Sacar like" : "Dar like"}
          className={cn(popBtn, "px-3", liked ? "bg-pop-pink" : "bg-white")}
        >
          <Heart className={cn("size-5", liked && "fill-black")} aria-hidden />
        </button>
        {p.state === "chat" && p.chatId ? (
          <button onClick={() => router.push(`/chamu/${slug}/chats/${p.chatId}`)} className={cn(popBtn, "flex-1 bg-pop-teal")}>
            <MessageCircle className="size-4" aria-hidden /> Abrir chat
          </button>
        ) : p.state === "received" && p.inviteId ? (
          <button onClick={() => run(() => answerInvite(slug, p.inviteId!, true))} disabled={pending} className={cn(popBtn, "flex-1 bg-pop-teal")}>
            <Check className="size-4" aria-hidden /> Te invitó: aceptar
          </button>
        ) : p.state === "sent" ? (
          <span className="flex flex-1 items-center justify-center rounded-xl border-[3px] border-dashed border-black/40 text-sm font-bold text-black/60">Invitación enviada ⏳</span>
        ) : p.state === "closed" ? (
          <span className="flex flex-1 items-center justify-center text-sm font-bold text-black/50">Chat cerrado</span>
        ) : (
          <>
            <button onClick={() => run(() => sendInvite(slug, p.id, true))} disabled={pending} className={cn(popBtn, "flex-1 bg-chamu px-2 whitespace-nowrap")}>
              🥂 Brindis
            </button>
            <button onClick={() => run(() => sendInvite(slug, p.id, false))} disabled={pending} className={cn(popBtn, "flex-1 bg-pop-teal px-2 whitespace-nowrap")}>
              <MessageCircle className="size-4" aria-hidden /> Chatear
            </button>
          </>
        )}
      </div>
      {msg && (
        <p className={cn("mt-3 rounded-xl border-2 border-black px-3 py-2 text-sm font-bold", msg.error ? "bg-pop-pink" : "bg-white")} role="status">
          {msg.error ?? msg.ok}
        </p>
      )}
      {menu && <SafetyMenu slug={slug} otherId={p.id} name={p.name} onClose={() => setMenu(false)} />}
    </article>
  );
}
