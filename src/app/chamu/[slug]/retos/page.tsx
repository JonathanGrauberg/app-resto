import { notFound, redirect } from "next/navigation";
import { Trophy } from "lucide-react";
import { db } from "@/lib/db";
import { cn } from "@/lib/format";
import { chamuTenant, touchProfile } from "@/lib/chamu/data";
import { chamuLobbyChannel, chamuPersonChannel } from "@/lib/realtime/server";
import { Live } from "../live";
import { TopBar, pixel, pop } from "../ui";
import { RetoCard } from "./reto-card";

export const metadata = { title: { absolute: "Retos · Chamu" } };

/** Retos de la noche: sacás la foto, la mandás y el local elige al ganador. */
export default async function RetosPage({ params }: PageProps<"/chamu/[slug]/retos">) {
  const { slug } = await params;
  const ctx = await chamuTenant(slug);
  if (!ctx) notFound();
  const me = await touchProfile(ctx.tenant.id);
  if (!me || me.banned) redirect(`/chamu/${slug}`);

  const [challenges, mine, winners, gallery] = await Promise.all([
    db.chamuChallenge.findMany({
      where: { tenantId: ctx.tenant.id, active: true },
      orderBy: { createdAt: "asc" },
      include: { _count: { select: { entries: true } } },
    }),
    db.chamuEntry.findMany({ where: { profileId: me.id } }),
    db.chamuEntry.findMany({
      where: { tenantId: ctx.tenant.id, winner: true, profile: { banned: false } },
      orderBy: { createdAt: "desc" },
      select: { id: true, profile: { select: { name: true } }, challenge: { select: { title: true } } },
      take: 10,
    }),
    // Fotos para votar (solo de los retos donde vota la gente).
    db.chamuEntry.findMany({
      where: { tenantId: ctx.tenant.id, challenge: { active: true, publicVote: true }, profile: { banned: false } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        challengeId: true,
        photoData: true,
        profileId: true,
        winner: true,
        profile: { select: { name: true } },
        _count: { select: { votes: true } },
        votes: { where: { profileId: me.id }, select: { id: true } },
      },
    }),
  ]);
  const byChallenge = new Map(mine.map((e) => [e.challengeId, e]));
  const prizes = mine.filter((e) => e.winner);

  return (
    <>
      <TopBar slug={slug} title="RETOS" />
      <Live scope="chamu" slug={slug} channel={chamuPersonChannel(ctx.tenant.id, me.id)} />
      <Live scope="chamu" slug={slug} channel={chamuLobbyChannel(ctx.tenant.id)} fallbackMs={30_000} />
      <main className="mx-auto w-full max-w-md flex-1 space-y-6 px-4 py-5">
        {/* Premios ganados: el código se muestra en la barra. */}
        {prizes.map((e) => {
          const c = challenges.find((x) => x.id === e.challengeId);
          return (
            <section key={e.id} className={cn(pop, "chamu-pop rounded-3xl bg-chamu p-5 text-center text-black shadow-[6px_6px_0_#ff6fb1]")}>
              <p className={cn(pixel, "text-[11px] leading-relaxed")}>{e.redeemedAt ? "PREMIO CANJEADO" : "¡GANASTE!"}</p>
              <p className="mt-2 text-sm font-bold">{c?.title ?? "Reto de la noche"}</p>
              {c?.prize && <p className="mt-1 text-2xl font-black">🎁 {c.prize}</p>}
              <p className={cn(pixel, "mt-4 inline-block rounded-xl border-[3px] border-black bg-white px-4 py-3 text-lg tracking-widest", e.redeemedAt && "line-through opacity-50")}>
                {e.voucherCode}
              </p>
              <p className="mt-3 text-sm font-semibold">{e.redeemedAt ? "Ya lo usaste. ¡Salud! 🥂" : "Mostrale este código al personal en la barra."}</p>
            </section>
          );
        })}

        <p className="text-sm text-white/70">
          Sacá la foto con la cámara y mandala. En los retos <b className="text-white">🏠 Elige la casa</b> la foto solo la ve el local; en los de{" "}
          <b className="text-white">❤️ Vota la gente</b> la ve todo el Chamu y se vota. Si salen otras personas, que estén de acuerdo.
        </p>

        {challenges.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <Trophy className="size-12 text-white/40" aria-hidden />
            <p className="text-lg font-black">Esta noche no hay retos</p>
          </div>
        ) : (
          <ul className="space-y-5">
            {challenges.map((c, i) => {
              const e = byChallenge.get(c.id);
              return (
                <RetoCard
                  key={c.id}
                  slug={slug}
                  index={i}
                  challenge={{ id: c.id, title: c.title, prize: c.prize, count: c._count.entries, publicVote: c.publicVote }}
                  entry={e ? { photo: e.photoData, winner: e.winner, onScreen: e.onScreen } : null}
                  gallery={gallery
                    .filter((g) => g.challengeId === c.id)
                    .map((g) => ({
                      id: g.id,
                      photo: g.photoData,
                      name: g.profile.name,
                      votes: g._count.votes,
                      voted: g.votes.length > 0,
                      mine: g.profileId === me.id,
                      winner: g.winner,
                    }))}
                />
              );
            })}
          </ul>
        )}

        {winners.length > 0 && (
          <section>
            <h2 className={cn(pixel, "mb-3 text-[10px] text-chamu")}>GANADORES DE LA NOCHE</h2>
            <ul className="space-y-2">
              {winners.map((w) => (
                <li key={w.id} className="flex items-center gap-2 rounded-xl border-2 border-white/15 px-3 py-2 text-sm">
                  <span aria-hidden>🏆</span>
                  <b>{w.profile.name}</b>
                  <span className="truncate text-white/60">· {w.challenge.title}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
