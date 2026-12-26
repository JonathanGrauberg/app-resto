import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, History } from "lucide-react";
import { requireTenantRole } from "@/lib/auth/guards";
import { ADMIN_ROLES } from "@/lib/auth/permissions";
import { HISTORY_DAYS, nightStart, purgeHistory } from "@/lib/chamu/data";
import { db } from "@/lib/db";
import { cn } from "@/lib/format";
import { getRegion } from "@/lib/region-server";
import { chamuPixel } from "../../fonts";

export const metadata: Metadata = { title: { absolute: "Historial · Chamu" }, robots: { index: false } };

const box = "rounded-2xl border-[3px] border-black shadow-[6px_6px_0_#000]";
const STATUS: Record<string, string> = { HIDDEN: "oculto", PENDING: "no se aprobó" };

/** Lo que se mandó a la pantalla las noches anteriores (7 días), por si pasó algo y lo quieren revisar. */
export default async function ChamuHistoryPage() {
  const { tenant } = await requireTenantRole(ADMIN_ROLES, "MURO");
  const settings = await db.tenantSettings.findUnique({ where: { tenantId: tenant.id }, select: { chamuWallId: true, chamuNightAt: true } });
  const region = await getRegion(tenant.id);
  const wallId = settings?.chamuWallId;
  if (wallId) await purgeHistory(wallId);
  const messages = wallId
    ? await db.wallMessage.findMany({
        where: { wallId, createdAt: { lt: nightStart(settings?.chamuNightAt) } },
        orderBy: { createdAt: "desc" },
        take: 1000,
      })
    : [];

  const day = (d: Date) =>
    d.toLocaleDateString(region.locale, { weekday: "long", day: "numeric", month: "long", timeZone: region.timezone });
  const time = (d: Date) => d.toLocaleTimeString(region.locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: region.timezone });
  const groups = new Map<string, typeof messages>();
  for (const m of messages) {
    const k = day(m.createdAt);
    groups.set(k, [...(groups.get(k) ?? []), m]);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/chamu/panel" className="inline-flex items-center gap-2 text-sm font-bold text-white/70 hover:text-white">
        <ArrowLeft className="size-4" aria-hidden /> Volver al panel
      </Link>
      <section className={cn(box, "bg-pop-pink p-5 text-black")}>
        <h1 className={cn(chamuPixel.className, "flex items-center gap-2 text-[11px] leading-relaxed")}>
          <History className="size-5" aria-hidden /> HISTORIAL DE LA PANTALLA
        </h1>
        <p className="mt-2 text-sm font-semibold">
          Lo que la gente mandó a la pantalla las noches anteriores. Se guarda {HISTORY_DAYS} días y después se borra solo. Los chats privados no se guardan.
        </p>
      </section>

      {groups.size === 0 && <p className="text-center text-sm text-white/60">Todavía no hay noches anteriores para mostrar.</p>}

      {[...groups].map(([label, list]) => (
        <section key={label} className="space-y-2">
          <h2 className="text-sm font-black text-chamu first-letter:uppercase">
            {label} <span className="font-semibold text-white/50 normal-case">· {list.length} mensajes</span>
          </h2>
          {list.map((m) => (
            <div key={m.id} className="rounded-xl border-[3px] border-black bg-white p-2.5 text-black">
              <p className="text-xs text-black/60">
                <b className="text-black">{m.authorName}</b> · {time(m.createdAt)}
                {STATUS[m.status] && <span className="ml-1 rounded bg-black/10 px-1.5 py-0.5 font-bold">{STATUS[m.status]}</span>}
              </p>
              <p className="text-sm font-semibold break-words">{m.text}</p>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
