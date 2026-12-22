"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/format";
import { postToScreen } from "../actions";
import { pop, popBtn } from "../ui";

const IDEAS = ["¡Feliz cumple! 🎂", "¡Salud por esta noche! 🥂", "Saludos a la mesa del fondo 👋"];

export function ScreenComposer({ slug, approval }: { slug: string; approval: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await postToScreen(slug, text);
          setMsg(res);
          if (res.ok) setText("");
          router.refresh();
        });
      }}
      className={cn(pop, "rounded-3xl bg-pop-teal p-4 text-black")}
    >
      <label htmlFor="screen-text" className="block text-xl font-black">
        ¿Qué querés que salga en la tele?
      </label>
      <textarea
        id="screen-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={140}
        rows={3}
        placeholder="Un saludo, un brindis, una dedicatoria…"
        className="mt-3 w-full resize-none rounded-xl border-[3px] border-black bg-white px-3 py-2 text-base"
      />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {IDEAS.map((i) => (
          <button key={i} type="button" onClick={() => setText(i)} className="rounded-full border-2 border-black bg-white/70 px-2.5 py-1 text-xs font-bold">
            {i}
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="mr-auto text-xs font-semibold text-black/60">
          {text.length}/140 · {approval ? "El local lo aprueba antes" : "Sale con tu apodo"}
        </span>
        <button type="submit" disabled={pending || !text.trim()} className={cn(popBtn, "bg-chamu")}>
          <Send className="size-4" aria-hidden /> {pending ? "Enviando…" : "Mandar"}
        </button>
      </div>
      {msg && <p className={cn("mt-3 rounded-xl border-2 border-black px-3 py-2 text-sm font-bold", msg.error ? "bg-pop-pink" : "bg-white")}>{msg.error ?? msg.ok}</p>}
    </form>
  );
}
