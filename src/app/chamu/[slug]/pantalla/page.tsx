import { notFound, redirect } from "next/navigation";
import { MonitorOff } from "lucide-react";
import { db } from "@/lib/db";
import { cn } from "@/lib/format";
import { chamuTenant, ensureChamuWall, touchProfile } from "@/lib/chamu/data";
import { wallChannel } from "@/lib/realtime/server";
import { Live } from "../live";
import { TopBar, pixel, pop } from "../ui";
import { ScreenComposer } from "./screen-composer";

export const metadata = { title: { absolute: "Pantalla gigante · Chamu" } };

const COLORS = ["bg-chamu", "bg-pop-pink", "bg-pop-teal", "bg-white"];

/** Escribir para la tele del bar + lo último que salió. */
export default async function PantallaPage({ params }: PageProps<"/chamu/[slug]/pantalla">) {
  const { slug } = await params;
  const ctx = await chamuTenant(slug);
  if (!ctx) notFound();
  const me = await touchProfile(ctx.tenant.id);
  if (!me || me.banned) redirect(`/chamu/${slug}`);

  if (!ctx.screen) {
    return (
      <>
        <TopBar slug={slug} title="PANTALLA" />
        <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <MonitorOff className="size-12 text-white/50" aria-hidden />
          <p className="text-xl font-black">La pantalla no está activa esta noche</p>
        </main>
      </>
    );
  }

  const wall = await ensureChamuWall(ctx.tenant.id, ctx.wallId);
  const [visible, mine] = await Promise.all([
    db.wallMessage.findMany({ where: { wallId: wall.id, status: "VISIBLE", createdAt: { gte: ctx.nightAt } }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.wallMessage.findMany({ where: { wallId: wall.id, authorKey: me.guestKey, status: "PENDING" }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  return (
    <>
      <TopBar slug={slug} title="PANTALLA GIGANTE" />
      <Live scope="muro" code={wall.code} channel={wallChannel(ctx.tenant.id, wall.id)} fallbackMs={20_000} />
      <main className="mx-auto w-full max-w-md flex-1 space-y-6 px-4 py-5">
        <ScreenComposer slug={slug} approval={wall.moderation === "APPROVE"} />

        {mine.length > 0 && (
          <section>
            <h2 className={cn(pixel, "mb-2 text-[10px] text-white/50")}>ESPERANDO APROBACIÓN</h2>
            <ul className="space-y-2">
              {mine.map((m) => (
                <li key={m.id} className="rounded-xl border-2 border-dashed border-white/25 px-3 py-2 text-sm text-white/70">
                  {m.text}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className={cn(pixel, "mb-3 text-[10px] text-chamu")}>EN LA PANTALLA</h2>
          {visible.length === 0 ? (
            <p className="text-sm text-white/60">Todavía no salió nada. ¡Estrenala vos!</p>
          ) : (
            <ul className="space-y-3">
              {visible.map((m, i) => (
                <li key={m.id} className={cn(pop, COLORS[i % COLORS.length], "rounded-2xl px-4 py-3 text-black")}>
                  <p className={cn(pixel, "text-[8px]")}>{m.authorName.toUpperCase()}</p>
                  <p className="mt-1 text-lg leading-snug font-black break-words">{m.text}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
