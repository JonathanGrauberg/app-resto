import { notFound, redirect } from "next/navigation";
import { Users } from "lucide-react";
import { db } from "@/lib/db";
import { ONLINE_MS, chamuTenant, levelOf, pair, touchProfile } from "@/lib/chamu/data";
import { chamuLobbyChannel } from "@/lib/realtime/server";
import { Live } from "../live";
import { TopBar } from "../ui";
import { PersonCard, type Person } from "./person-card";

export const metadata = { title: { absolute: "Gente · Chamu" } };

/** Quiénes están en el Chamu del local esta noche (los que no están en modo invisible). */
export default async function GentePage({ params }: PageProps<"/chamu/[slug]/gente">) {
  const { slug } = await params;
  const ctx = await chamuTenant(slug);
  if (!ctx) notFound();
  const me = await touchProfile(ctx.tenant.id);
  if (!me || me.banned) redirect(`/chamu/${slug}`);

  const now = new Date();
  const people = await db.chamuProfile.findMany({
    where: {
      tenantId: ctx.tenant.id,
      id: { notIn: [me.id, ...me.blockedIds] },
      hidden: false,
      banned: false,
      expiresAt: { gt: now },
      NOT: { blockedIds: { has: me.id } },
    },
    include: { _count: { select: { likesGot: true, chatsA: true, chatsB: true } } },
    orderBy: { lastSeenAt: "desc" },
    take: 200,
  });
  const ids = people.map((p) => p.id);
  const [myLikes, sent, received, chats] = ids.length
    ? await Promise.all([
        db.chamuLike.findMany({ where: { fromId: me.id, toId: { in: ids } }, select: { toId: true } }),
        db.chamuInvite.findMany({ where: { fromId: me.id, toId: { in: ids }, status: "PENDING" }, select: { toId: true } }),
        db.chamuInvite.findMany({ where: { toId: me.id, fromId: { in: ids }, status: "PENDING" }, select: { fromId: true, id: true } }),
        db.chamuChat.findMany({ where: { OR: [{ aId: me.id }, { bId: me.id }] }, select: { id: true, aId: true, bId: true, closedAt: true } }),
      ])
    : [[], [], [], []];

  const list: Person[] = people.map((p) => {
    const key = pair(me.id, p.id);
    const chat = chats.find((c) => c.aId === key.aId && c.bId === key.bId);
    const inv = received.find((r) => r.fromId === p.id);
    const nChats = p._count.chatsA + p._count.chatsB;
    return {
      id: p.id,
      name: p.name,
      bio: p.bio,
      photo: p.photoData,
      avatar: p.avatar,
      online: now.getTime() - p.lastSeenAt.getTime() < ONLINE_MS,
      likes: p._count.likesGot,
      chats: nChats,
      level: levelOf(p._count.likesGot, nChats).level,
      liked: myLikes.some((l) => l.toId === p.id),
      state: chat ? (chat.closedAt ? "closed" : "chat") : inv ? "received" : sent.some((s) => s.toId === p.id) ? "sent" : "none",
      chatId: chat?.id ?? null,
      inviteId: inv?.id ?? null,
    };
  });
  // Primero los que están ahora; entre ellos, los de más likes.
  list.sort((a, b) => Number(b.online) - Number(a.online) || b.likes - a.likes);

  return (
    <>
      <TopBar slug={slug} title="GENTE" />
      <Live scope="chamu" slug={slug} channel={chamuLobbyChannel(ctx.tenant.id)} fallbackMs={20_000} />
      <main className="mx-auto w-full max-w-md flex-1 space-y-4 px-4 py-5">
        {me.hidden && (
          <p className="rounded-2xl border-2 border-white/20 bg-white/5 px-4 py-3 text-sm text-white/80">
            👻 Estás en modo invisible: vos ves a los demás, pero no aparecés en la lista. Lo cambiás en tu perfil.
          </p>
        )}
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center text-white/70">
            <Users className="size-12 text-chamu" aria-hidden />
            <p className="text-lg font-black text-white">Todavía no hay nadie más</p>
            <p className="max-w-xs text-sm">Cuando alguien del bar escanee el QR de Chamu, aparece acá. ¡Pasale el QR a tu mesa!</p>
          </div>
        ) : (
          list.map((p) => <PersonCard key={p.id} slug={slug} person={p} />)
        )}
      </main>
    </>
  );
}
