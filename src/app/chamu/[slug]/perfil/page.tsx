import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { chamuTenant, levelOf, touchProfile } from "@/lib/chamu/data";
import { TopBar } from "../ui";
import { ProfileEditor } from "./profile-editor";

export const metadata = { title: { absolute: "Mi perfil · Chamu" } };

export default async function PerfilPage({ params }: PageProps<"/chamu/[slug]/perfil">) {
  const { slug } = await params;
  const ctx = await chamuTenant(slug);
  if (!ctx) notFound();
  const me = await touchProfile(ctx.tenant.id);
  if (!me || me.banned) redirect(`/chamu/${slug}`);
  const [likes, chats] = await Promise.all([
    db.chamuLike.count({ where: { toId: me.id } }),
    db.chamuChat.count({ where: { OR: [{ aId: me.id }, { bId: me.id }] } }),
  ]);
  const lvl = levelOf(likes, chats);

  return (
    <>
      <TopBar slug={slug} title="MI PERFIL" />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-5">
        <ProfileEditor
          slug={slug}
          initial={{ name: me.name, bio: me.bio ?? "", photo: me.photoData, avatar: me.avatar }}
          hidden={me.hidden}
          stats={{ likes, chats, level: lvl.level, progress: lvl.progress }}
          endsAt={me.expiresAt.toLocaleTimeString(ctx.region.locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ctx.region.timezone })}
        />
      </main>
    </>
  );
}
