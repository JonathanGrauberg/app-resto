import Link from "next/link";
import { notFound } from "next/navigation";
import { Ban, Lock, MessageCircle, Monitor, Trophy, Users } from "lucide-react";
import { ChamuMark } from "@/components/chamu-mark";
import { db } from "@/lib/db";
import { cn } from "@/lib/format";
import { chamuTenant, onlineSince, cleanupNight, inboxCounts, levelOf, touchProfile } from "@/lib/chamu/data";
import { chamuPersonChannel } from "@/lib/realtime/server";
import { Live } from "./live";
import { Avatar, Count, pixel, pop } from "./ui";
import { InstallChamu } from "../install-chamu";
import { Welcome } from "./welcome";

/** Chamu de un local: bienvenida y perfil la primera vez; después, las 4 cards. */
export default async function ChamuVenuePage({ params, searchParams }: PageProps<"/chamu/[slug]">) {
  const { slug } = await params;
  const { c } = await searchParams;
  const ctx = await chamuTenant(slug);
  if (!ctx) notFound();
  await cleanupNight(ctx.tenant.id);
  const me = await touchProfile(ctx.tenant.id);

  if (!me) return <Welcome slug={slug} venue={ctx.tenant.name} cover={ctx.cover} screen={ctx.screen} geo={!!ctx.geo} presetCode={typeof c === "string" ? c : ""} />;
  if (me.banned) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        <Ban className="size-12 text-pop-pink" aria-hidden />
        <h1 className="text-2xl font-black">El local te sacó de Chamu por esta noche</h1>
        <p className="max-w-sm text-sm text-white/70">Si creés que es un error, hablalo con el personal.</p>
      </main>
    );
  }

  const since = onlineSince();
  const [online, likes, inbox, retos, wins] = await Promise.all([
    db.chamuProfile.count({
      where: {
        tenantId: ctx.tenant.id,
        id: { notIn: [me.id, ...me.blockedIds] },
        hidden: false,
        banned: false,
        lastSeenAt: { gte: since },
        expiresAt: { gt: new Date() },
        NOT: { blockedIds: { has: me.id } },
      },
    }),
    db.chamuLike.count({ where: { toId: me.id } }),
    inboxCounts(me.id),
    db.chamuChallenge.count({ where: { tenantId: ctx.tenant.id, active: true } }),
    db.chamuEntry.count({ where: { profileId: me.id, winner: true, redeemedAt: null } }),
  ]);
  const lvl = levelOf(likes, inbox.chats);

  const cards = [
    {
      href: `/chamu/${slug}/gente`,
      icon: Users,
      title: "Gente",
      text: online ? `${online} ${online === 1 ? "persona" : "personas"} en el Chamu ahora` : "Mirá quién está en el bar",
      bg: "bg-chamu",
      badge: 0,
    },
    {
      href: `/chamu/${slug}/chats`,
      icon: MessageCircle,
      title: "Mis chats",
      text: inbox.invites ? `${inbox.invites} ${inbox.invites === 1 ? "invitación" : "invitaciones"} para vos` : inbox.chats ? "Tus charlas de la noche" : "Acá aparecen tus charlas",
      bg: "bg-pop-pink",
      badge: inbox.invites + inbox.unread,
    },
    ...(retos > 0
      ? [
          {
            href: `/chamu/${slug}/retos`,
            icon: Trophy,
            title: "Retos",
            text: wins ? "¡Ganaste! Mirá tu premio 🎁" : `${retos} ${retos === 1 ? "reto" : "retos"} con premio esta noche`,
            bg: "bg-[#ff8a3d]",
            badge: wins,
          },
        ]
      : []),
    ...(ctx.screen
      ? [{ href: `/chamu/${slug}/pantalla`, icon: Monitor, title: "Pantalla gigante", text: "Escribí algo para la tele del bar", bg: "bg-pop-teal", badge: 0 }]
      : []),
  ];

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-10">
      <Live scope="chamu" slug={slug} channel={chamuPersonChannel(ctx.tenant.id, me.id)} />
      <header className="flex items-center gap-3 py-4">
        <ChamuMark className="h-9" />
        <div className="mr-auto min-w-0">
          <p className={cn(pixel, "text-[9px] leading-relaxed text-chamu")}>CHAMU</p>
          <p className="truncate text-sm font-bold text-white/80">{ctx.tenant.name}</p>
        </div>
        <Link href={`/chamu/${slug}/perfil`} aria-label="Mi perfil" className="flex items-center gap-2">
          <span className="hidden text-right sm:block">
            <span className="block text-sm font-black">{me.name}</span>
            <span className={cn(pixel, "block text-[8px] text-chamu")}>NIVEL {lvl.level}</span>
          </span>
          <Avatar photo={me.photoData} avatar={me.avatar} name={me.name} size={44} />
        </Link>
      </header>

      {/* Mi nivel */}
      <Link href={`/chamu/${slug}/perfil`} className={cn(pop, "mb-5 block rounded-2xl bg-white p-3 text-black shadow-[5px_5px_0_#fcee21]")}>
        <div className="flex items-center justify-between gap-2">
          <p className="truncate font-black">Hola, {me.name} 👋</p>
          <p className={cn(pixel, "shrink-0 text-[9px]")}>NV {lvl.level}</p>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-black bg-black/10" aria-label={`Progreso del nivel: ${Math.round(lvl.progress * 100)}%`}>
          <div className="h-full bg-pop-teal" style={{ width: `${Math.max(6, lvl.progress * 100)}%` }} />
        </div>
        <p className="mt-1.5 text-xs font-semibold text-black/60">
          ❤️ {likes} likes · 💬 {inbox.chats} chats {me.hidden && "· 👻 modo invisible"}
        </p>
      </Link>

      <div className="grid flex-1 auto-rows-fr gap-4">
        {cards.map(({ href, icon: Icon, title, text, bg, badge }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              pop,
              bg,
              "relative flex min-h-32 flex-col justify-between rounded-3xl p-5 text-black transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#000]",
            )}
          >
            <div className="flex items-start justify-between">
              <span className="rounded-xl border-[3px] border-black bg-white p-2">
                <Icon className="size-7" aria-hidden />
              </span>
              <Count n={badge} className="text-xs" />
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tight">{title}</h2>
              <p className="text-sm font-semibold text-black/75">{text}</p>
            </div>
          </Link>
        ))}
        {retos === 0 && (
          <div className={cn(pop, "relative flex min-h-32 flex-col justify-between rounded-3xl bg-zinc-800 p-5 text-white/60")} aria-disabled>
            <div className="flex items-start justify-between">
              <span className="rounded-xl border-[3px] border-black bg-white/10 p-2">
                <Trophy className="size-7" aria-hidden />
              </span>
              <span className={cn(pixel, "inline-flex items-center gap-1.5 rounded-full border-2 border-white/30 px-2 py-1 text-[8px]")}>
                <Lock className="size-3" aria-hidden /> SIN RETOS
              </span>
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tight">Retos</h2>
              <p className="text-sm font-semibold">Esta noche el local no armó retos</p>
            </div>
          </div>
        )}
      </div>
      <InstallChamu variant="guest" storageKey={slug} venue={ctx.tenant.name} />
    </main>
  );
}
