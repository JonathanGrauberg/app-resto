"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cn } from "@/lib/format";
import { answerInvite } from "../actions";
import { Avatar, pop, popBtn } from "../ui";

/** Invitación recibida: aceptar abre el chat; "Ahora no" no le avisa nada feo a la otra persona. */
export function InviteRow(props: { slug: string; id: string; brindis: boolean; name: string; bio: string | null; photo: string | null; avatar: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const answer = (accept: boolean) =>
    start(async () => {
      const res = await answerInvite(props.slug, props.id, accept);
      if (res.error) return setError(res.error);
      if (res.ok === "chat" && res.id) return router.push(`/chamu/${props.slug}/chats/${res.id}`);
      router.refresh();
    });

  return (
    <div className={cn(pop, "rounded-2xl bg-chamu p-4 text-black")}>
      <div className="flex items-center gap-3">
        <Avatar photo={props.photo} avatar={props.avatar} name={props.name} size={56} />
        <div className="min-w-0">
          <p className="font-black">
            {props.name} {props.brindis ? "te mandó un brindis 🥂" : "quiere chatear con vos"}
          </p>
          {props.bio && <p className="truncate text-sm font-medium text-black/70">{props.bio}</p>}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button onClick={() => answer(false)} disabled={pending} className={cn(popBtn, "flex-1 bg-white")}>
          Ahora no
        </button>
        <button onClick={() => answer(true)} disabled={pending} className={cn(popBtn, "flex-1 bg-pop-teal")}>
          {props.brindis ? "¡Salud! 🥂" : "Aceptar"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm font-bold">{error}</p>}
    </div>
  );
}
