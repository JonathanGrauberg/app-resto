import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { blockedBetween, chamuTenant, touchProfile } from "@/lib/chamu/data";
import { chamuChatChannel } from "@/lib/realtime/server";
import { Live } from "../../live";
import { ChatThread } from "./chat-thread";

export const metadata = { title: { absolute: "Chat · Chamu" } };

/** Chat de a dos. */
export default async function ChamuChatPage({ params }: PageProps<"/chamu/[slug]/chats/[id]">) {
  const { slug, id } = await params;
  const ctx = await chamuTenant(slug);
  if (!ctx) notFound();
  const me = await touchProfile(ctx.tenant.id);
  if (!me || me.banned) redirect(`/chamu/${slug}`);
  const chat = await db.chamuChat.findFirst({
    where: { id, tenantId: ctx.tenant.id, OR: [{ aId: me.id }, { bId: me.id }] },
    include: { a: true, b: true, messages: { orderBy: { createdAt: "asc" }, take: 300 } },
  });
  if (!chat) redirect(`/chamu/${slug}/chats`);
  const other = chat.aId === me.id ? chat.b : chat.a;
  const closed = !!chat.closedAt || other.banned || blockedBetween(me, other);
  // Abrirlo = leído.
  await db.chamuChat.update({ where: { id: chat.id }, data: chat.aId === me.id ? { aReadAt: new Date() } : { bReadAt: new Date() } });

  return (
    <>
      <Live scope="chamuchat" slug={slug} code={chat.id} channel={chamuChatChannel(ctx.tenant.id, chat.id)} fallbackMs={8_000} />
      <ChatThread
        slug={slug}
        chatId={chat.id}
        closed={closed}
        other={{ id: other.id, name: other.name, bio: other.bio, photo: other.photoData, avatar: other.avatar }}
        messages={chat.messages.map((m) => ({ id: m.id, mine: m.fromId === me.id, text: m.text, at: m.createdAt.toISOString() }))}
        timezone={ctx.region.timezone}
        locale={ctx.region.locale}
      />
    </>
  );
}
