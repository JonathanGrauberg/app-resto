"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { ArrowLeft, MoreVertical, Send } from "lucide-react";
import { cn } from "@/lib/format";
import { sendChamuMessage } from "../../actions";
import { SafetyMenu } from "../../safety-menu";
import { Avatar, pop } from "../../ui";

type Msg = { id: string; mine: boolean; text: string; at: string; sending?: boolean };

const ICEBREAKERS = ["¡Salud! 🥂", "¿Qué están tomando?", "¿Primera vez en el bar?", "Me gustó tu frase 😄"];

export function ChatThread({
  slug,
  chatId,
  closed,
  other,
  messages,
  timezone,
  locale,
}: {
  slug: string;
  chatId: string;
  closed: boolean;
  other: { id: string; name: string; bio: string | null; photo: string | null; avatar: number };
  messages: Msg[];
  timezone: string;
  locale: string;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [, start] = useTransition();
  const [list, addOptimistic] = useOptimistic(messages, (cur, m: Msg) => [...cur, m]);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [list.length]);

  const send = (value: string) => {
    const t = value.trim();
    if (!t) return;
    setError(null);
    setText("");
    start(async () => {
      addOptimistic({ id: `tmp-${Date.now()}`, mine: true, text: t, at: new Date().toISOString(), sending: true });
      const res = await sendChamuMessage(slug, chatId, t);
      if (res.error) {
        setError(res.error);
        setText(t);
      }
      router.refresh();
    });
  };

  const time = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: timezone });

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-3 border-b-[3px] border-black bg-black px-3 py-2.5">
        <Link href={`/chamu/${slug}/chats`} aria-label="Volver a mis chats" className={cn(pop, "rounded-lg bg-chamu p-1.5 text-black shadow-[3px_3px_0_#fff]")}>
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <Avatar photo={other.photo} avatar={other.avatar} name={other.name} size={40} />
        <div className="mr-auto min-w-0">
          <p className="truncate font-black">{other.name}</p>
          {other.bio && <p className="truncate text-xs text-white/60">{other.bio}</p>}
        </div>
        <button onClick={() => setMenu(true)} aria-label="Bloquear o reportar" className="rounded-full p-2 text-white/80 hover:bg-white/10">
          <MoreVertical className="size-5" aria-hidden />
        </button>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {list.length === 0 && !closed && (
          <div className="py-8 text-center">
            <p className="text-lg font-black">¡Se aceptaron! 🎉</p>
            <p className="mt-1 text-sm text-white/60">Rompé el hielo:</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {ICEBREAKERS.map((i) => (
                <button key={i} onClick={() => send(i)} className="rounded-full border-2 border-chamu px-3 py-1.5 text-sm font-bold text-chamu hover:bg-chamu hover:text-black">
                  {i}
                </button>
              ))}
            </div>
          </div>
        )}
        {list.map((m) => (
          <div key={m.id} className={cn("flex", m.mine ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[80%] rounded-2xl border-[3px] border-black px-3.5 py-2 text-[15px] font-medium break-words text-black",
                m.mine ? "rounded-br-md bg-chamu" : "rounded-bl-md bg-white",
                m.sending && "opacity-60",
              )}
            >
              {m.text}
              <span className="ml-2 align-bottom text-[10px] font-semibold text-black/50">{time(m.at)}</span>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>

      {closed ? (
        <p className="border-t-[3px] border-black bg-zinc-900 px-4 py-4 text-center text-sm text-white/70">Este chat se cerró. No se pueden mandar más mensajes.</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
          className="border-t-[3px] border-black bg-zinc-950 px-3 py-3"
        >
          {error && <p className="mb-2 rounded-xl border-2 border-black bg-pop-pink px-3 py-2 text-sm font-bold text-black">{error}</p>}
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={140}
              placeholder="Escribí un mensaje…"
              aria-label="Mensaje"
              className="h-12 min-w-0 flex-1 rounded-xl border-[3px] border-black bg-white px-4 text-base text-black"
            />
            <button type="submit" disabled={!text.trim()} aria-label="Enviar" className={cn(pop, "rounded-xl bg-chamu px-4 text-black shadow-[3px_3px_0_#fff] disabled:opacity-50")}>
              <Send className="size-5" aria-hidden />
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-white/40">No se pueden pasar teléfonos ni redes. El chat se borra al terminar la noche.</p>
        </form>
      )}
      {menu && <SafetyMenu slug={slug} otherId={other.id} name={other.name} onClose={() => setMenu(false)} after={`/chamu/${slug}/chats`} />}
    </div>
  );
}
