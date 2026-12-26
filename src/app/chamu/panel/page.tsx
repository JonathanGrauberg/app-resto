import { requireTenantRole } from "@/lib/auth/guards";
import { ADMIN_ROLES } from "@/lib/auth/permissions";
import { STATUS_SELECT, chamuStatus, cleanupNight, ensureChamuWall, nightStart, onlineSince } from "@/lib/chamu/data";
import { entryCode } from "@/lib/chamu/entry";
import { db } from "@/lib/db";
import { getRegion } from "@/lib/region-server";
import { NightCard, ReportsCard, ScreenCard, SettingsCard, AutoRefresh } from "./panel";
import { RetosCard } from "./retos";
import { StateCard } from "./state-card";

/** "Chamu esta noche": cuánta gente hay, el QR, la pantalla, los reportes y lo poco que se configura. */
export default async function ChamuPanelPage() {
  const { tenant, demo } = await requireTenantRole(ADMIN_ROLES, "MURO");
  await cleanupNight(tenant.id);
  const settings = await db.tenantSettings.findUnique({
    where: { tenantId: tenant.id },
    select: { chamuScreen: true, coverImageUrl: true, blockedWords: true, chamuGeo: true, chamuLat: true, chamuLng: true, ...STATUS_SELECT },
  });
  const wall = await ensureChamuWall(tenant.id, settings?.chamuWallId ?? null);
  const region = await getRegion(tenant.id);
  const status = await chamuStatus(tenant.id, region.timezone, settings);

  const [people, online, chats, reports, messages, challenges] = await Promise.all([
    db.chamuProfile.count({ where: { tenantId: tenant.id, banned: false } }),
    db.chamuProfile.count({ where: { tenantId: tenant.id, banned: false, lastSeenAt: { gte: onlineSince() } } }),
    db.chamuChat.count({ where: { tenantId: tenant.id, closedAt: null } }),
    db.chamuReport.findMany({
      where: { tenantId: tenant.id, resolvedAt: null },
      include: { from: { select: { name: true } }, to: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    db.wallMessage.findMany({ where: { wallId: wall.id, createdAt: { gte: nightStart(settings?.chamuNightAt) } }, orderBy: { createdAt: "desc" }, take: 40 }),
    db.chamuChallenge.findMany({
      where: { tenantId: tenant.id },
      orderBy: [{ active: "desc" }, { createdAt: "asc" }],
      include: {
        entries: {
          where: { profile: { banned: false } },
          orderBy: [{ winner: "desc" }, { createdAt: "desc" }],
          take: 40,
          include: { profile: { select: { name: true } }, _count: { select: { votes: true } } },
        },
      },
    }),
  ]);
  const time = (d: Date) => d.toLocaleTimeString(region.locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: region.timezone });

  return (
    <div className="space-y-6">
      <AutoRefresh />
      <StateCard state={status.state} scheduled={status.scheduled} open={status.open} close={status.close} demo={demo} />
      <NightCard slug={tenant.slug} venue={tenant.name} online={online} people={people} chats={chats} reports={reports.length} />

      <RetosCard
        challenges={challenges.map((c) => ({
          id: c.id,
          title: c.title,
          prize: c.prize,
          active: c.active,
          publicVote: c.publicVote,
          entries: [...c.entries].sort((a, b) => (c.publicVote ? b._count.votes - a._count.votes : 0)).map((e) => ({
            id: e.id,
            name: e.profile.name,
            photo: e.photoData,
            winner: e.winner,
            code: e.voucherCode,
            redeemed: !!e.redeemedAt,
            onScreen: e.onScreen,
            at: time(e.createdAt),
            votes: e._count.votes,
          })),
        }))}
        screen={settings?.chamuScreen ?? true}
      />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          <ReportsCard
            reports={reports.map((r) => ({
              id: r.id,
              toId: r.toId,
              toName: r.to.name,
              fromName: r.from.name,
              reason: r.reason,
              context: r.context,
              at: time(r.createdAt),
            }))}
          />
          <ScreenCard
            on={settings?.chamuScreen ?? true}
            wallId={wall.id}
            approve={wall.moderation === "APPROVE"}
            screenPath={`/${tenant.slug}/pantalla/${wall.screenToken}`}
            messages={messages.map((m) => ({ id: m.id, name: m.authorName, text: m.text, status: m.status, at: time(m.createdAt) }))}
          />
        </div>
        <SettingsCard
          demo={demo}
          name={tenant.name}
          slug={tenant.slug}
          cover={settings?.coverImageUrl ?? null}
          words={settings?.blockedWords ?? []}
          geo={{ on: settings?.chamuGeo ?? false, saved: settings?.chamuLat != null, code: entryCode(tenant.id) }}
        />
      </div>
    </div>
  );
}
