import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { cn } from "@/lib/format";
import { chamuTenant, touchProfile } from "@/lib/chamu/data";
import { chamuPersonChannel } from "@/lib/realtime/server";
import { Live } from "../live";
import { Avatar, TopBar, pixel, pop } from "../ui";
import { InviteRow } from "./invite-row";

export const metadata = { title: { absolute: "Mis chats · Chamu" } };

/** Invitaciones recibidas arriba; después, los chats de la noche. */
export default async function ChatsPage({ params }: PageProps<"/chamu/[slug]/chats">) {
  const { slug } = await params;
  const ctx = await chamuTenant(slug);
  if (!ctx) notFound();
  const me = await touchProfile(ctx.tenant.id);
  if (!me || me.banned) redirect(`/chamu/${slug}`);

  const live = { banned: false, expiresAt: { gt: new Date() } };
  const [invites, sent, chats] = await Promise.all([
    db.chamuInvite.findMany({ where: { toId: me.id, status: "PENDING", from: live }, include: { from: true }, orderBy: { createdAt: "desc" } }),
    db.chamuInvite.findMany({ where: { fromId: me.id, status: "PENDING", to: live }, include: { to: true }, orderBy: { createdAt: "desc" } }),
    db.chamuChat.findMany({
      where: { OR: [{ aId: me.id }, { bId: me.id }] },
      include: { a: true, b: true, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: { lastAt: "desc" },
    }),
  ]);

  return (
    <>
      <TopBar slug={slug} title="MIS CHATS" />
      <Live scope="chamu" slug={slug} channel={chamuPersonChannel(ctx.tenant.id, me.id)} />
      <main className="mx-auto w-full max-w-md flex-1 space-y-6 px-4 py-5">
        {invites.length > 0 && (
          <section>
            <h2 className={cn(pixel, "mb-3 text-[10px] text-chamu")}>TE INVITARON ({invites.length})</h2>
            <div className="space-y-3">
              {invites.map((i) => (
                <InviteRow key={i.id} slug={slug} id={i.id} brindis={i.brindis} name={i.from.name} bio={i.from.bio} photo={i.from.photoData} avatar={i.from.avatar} />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className={cn(pixel, "mb-3 text-[10px] text-chamu")}>CHATS</h2>
          {chats.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-white/20 px-6 py-10 text-center text-white/70">
              <MessageCircle className="size-10 text-pop-pink" aria-hidden />
              <p className="font-black text-white">Todavía no tenés chats</p>
              <p className="text-sm">
                Andá a{" "}
                <Link href={`/chamu/${slug}/gente`} className="font-bold text-chamu underline">
                  Gente
                </Link>{" "}
                y mandale un brindis a alguien. Si acepta, el chat aparece acá.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {chats.map((c) => {
                const other = c.aId === me.id ? c.b : c.a;
                const read = c.aId === me.id ? c.aReadAt : c.bReadAt;
                const last = c.messages[0];
                const unread = !!last && last.fromId !== me.id && c.lastAt > read;
                return (
                  <Link
                    key={c.id}
                    href={`/chamu/${slug}/chats/${c.id}`}
                    className={cn(pop, "flex items-center gap-3 rounded-2xl p-3 text-black", c.closedAt ? "bg-zinc-400" : "bg-white", unread && "shadow-[5px_5px_0_#ff5fa2]")}
                  >
                    <Avatar photo={other.photoData} avatar={other.avatar} name={other.name} size={52} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-black">{other.name}</p>
                      <p className={cn("truncate text-sm", unread ? "font-bold" : "text-black/60")}>
                        {c.closedAt ? "Chat cerrado" : last ? `${last.fromId === me.id ? "Vos: " : ""}${last.text}` : "¡Aceptó! Escribile vos primero 👋"}
                      </p>
                    </div>
                    {unread && <span className="size-3.5 shrink-0 rounded-full border-2 border-black bg-pop-pink" aria-label="Mensajes sin leer" />}
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {sent.length > 0 && (
          <section>
            <h2 className={cn(pixel, "mb-3 text-[10px] text-white/50")}>ESPERANDO RESPUESTA</h2>
            <div className="flex flex-wrap gap-2">
              {sent.map((s) => (
                <span key={s.id} className="inline-flex items-center gap-2 rounded-full border-2 border-white/20 py-1 pr-3 pl-1 text-sm font-semibold text-white/80">
                  <Avatar photo={s.to.photoData} avatar={s.to.avatar} name={s.to.name} size={28} className="rounded-full border-2" />
                  {s.to.name} {s.brindis ? "🥂" : "⏳"}
                </span>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
